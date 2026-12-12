import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import type { DatasetProfile } from './src/types/analytics.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function createAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const analysisResponseSchema = {
  type: Type.OBJECT,
  properties: {
    datasetSummary: {
      type: Type.OBJECT,
      properties: {
        domain: { type: Type.STRING },
        overview: { type: Type.STRING },
        readinessAssessment: { type: Type.STRING },
      },
      required: ['domain', 'overview', 'readinessAssessment'],
    },
    dataQualityAndPreprocessing: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          issue: { type: Type.STRING },
          affectedColumns: { type: Type.ARRAY, items: { type: Type.STRING } },
          severity: { type: Type.STRING },
          impact: { type: Type.STRING },
          preprocessingStep: { type: Type.STRING },
        },
        required: ['issue', 'affectedColumns', 'severity', 'impact', 'preprocessingStep'],
      },
    },
    analyticalObjectives: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          problemType: { type: Type.STRING },
          targetVariable: { type: Type.STRING },
          inputVariables: { type: Type.ARRAY, items: { type: Type.STRING } },
          businessQuestion: { type: Type.STRING },
          successMetric: { type: Type.STRING },
        },
        required: [
          'title',
          'problemType',
          'targetVariable',
          'inputVariables',
          'businessQuestion',
          'successMetric',
        ],
      },
    },
    rankedAlgorithms: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          rank: { type: Type.INTEGER },
          algorithmName: { type: Type.STRING },
          category: { type: Type.STRING },
          suitabilityScore: { type: Type.INTEGER },
          applicableObjectives: { type: Type.ARRAY, items: { type: Type.STRING } },
          strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
          limitations: { type: Type.ARRAY, items: { type: Type.STRING } },
          dataRequirements: { type: Type.STRING },
        },
        required: [
          'rank',
          'algorithmName',
          'category',
          'suitabilityScore',
          'applicableObjectives',
          'strengths',
          'limitations',
          'dataRequirements',
        ],
      },
    },
    bestAlgorithmPerObjective: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          objectiveTitle: { type: Type.STRING },
          targetVariable: { type: Type.STRING },
          recommendedAlgorithm: { type: Type.STRING },
          alternativeAlgorithm: { type: Type.STRING },
          justification: { type: Type.STRING },
          evaluationMetrics: { type: Type.ARRAY, items: { type: Type.STRING } },
          implementationNotes: { type: Type.STRING },
        },
        required: [
          'objectiveTitle',
          'targetVariable',
          'recommendedAlgorithm',
          'alternativeAlgorithm',
          'justification',
          'evaluationMetrics',
          'implementationNotes',
        ],
      },
    },
    statisticalTechniques: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          techniqueName: { type: Type.STRING },
          purpose: { type: Type.STRING },
          applicableColumns: { type: Type.ARRAY, items: { type: Type.STRING } },
          expectedInsight: { type: Type.STRING },
        },
        required: ['techniqueName', 'purpose', 'applicableColumns', 'expectedInsight'],
      },
    },
    businessApplicationsAndLimitations: {
      type: Type.OBJECT,
      properties: {
        applications: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              useCase: { type: Type.STRING },
              stakeholders: { type: Type.STRING },
              expectedOutcome: { type: Type.STRING },
            },
            required: ['useCase', 'stakeholders', 'expectedOutcome'],
          },
        },
        expectedOutcomes: { type: Type.ARRAY, items: { type: Type.STRING } },
        datasetLimitations: { type: Type.ARRAY, items: { type: Type.STRING } },
        ethicalAndBiasConsiderations: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: [
        'applications',
        'expectedOutcomes',
        'datasetLimitations',
        'ethicalAndBiasConsiderations',
      ],
    },
  },
  required: [
    'datasetSummary',
    'dataQualityAndPreprocessing',
    'analyticalObjectives',
    'rankedAlgorithms',
    'bestAlgorithmPerObjective',
    'statisticalTechniques',
    'businessApplicationsAndLimitations',
  ],
};

function buildAnalysisPrompt(profile: DatasetProfile, focusTarget?: string, businessGoal?: string): string {
  const columnDigest = profile.columns.map((col) => ({
    name: col.name,
    inferredType: col.inferredType,
    nonNullCount: col.nonNullCount,
    missingCount: col.missingCount,
    missingPercent: col.missingPercent,
    uniqueCount: col.uniqueCount,
    sampleValues: col.sampleValues.slice(0, 5),
    numericStats: col.numericStats,
    topValues: col.topValues?.slice(0, 5),
  }));

  const sampleRows = profile.previewRows.slice(0, 12);

  return [
    'Analyze the following tabular dataset profile and sample rows to produce a rigorous, practical data science and analytics advisory report.',
    '',
    `File Name: ${profile.fileName}`,
    profile.sheetName ? `Worksheet: ${profile.sheetName}` : '',
    `Total Rows: ${profile.rowCount}`,
    `Total Columns: ${profile.columnCount}`,
    `Missing Cells: ${profile.totalMissingCells} (${profile.overallMissingPercent}%)`,
    `Exact Duplicate Rows: ${profile.duplicateRowCount}`,
    focusTarget ? `User-Specified Focus Target Variable: ${focusTarget}` : '',
    businessGoal ? `User-Specified Business Goal / Context: ${businessGoal}` : '',
    '',
    'Column Profiles:',
    JSON.stringify(columnDigest, null, 2),
    '',
    'Sample Rows (first up to 12 rows):',
    JSON.stringify(sampleRows, null, 2),
    '',
    'Requirements for your JSON response:',
    '1. dataQualityAndPreprocessing: Identify concrete data quality issues grounded in the actual column names, missing percentages, cardinality (e.g., ID columns, constant columns, high-cardinality categoricals), skew/outliers from numeric stats, mixed types, or duplicate rows. Severity MUST be strictly one of "High", "Medium", or "Low". Give specific preprocessing steps (imputation, encoding, scaling, deduplication, leakage checks).',
    '2. analyticalObjectives: Propose 3 to 5 realistic analytical objectives suited to these exact columns (including supervised and unsupervised/time-series where applicable). Clearly identify exact column names for targetVariable (or "None (Unsupervised)" for clustering/anomaly tasks) and inputVariables.',
    '3. rankedAlgorithms: Rank 5 to 7 machine learning algorithms from best fit (rank 1) downward. Include suitabilityScore (integer 1-100) reflecting dataset size, feature mix, missingness, and noise tolerance, plus strengths, limitations, and dataRequirements.',
    '4. bestAlgorithmPerObjective: Map each analytical objective from section 2 to the single best recommended algorithm, an alternative algorithm, a rigorous justification referencing dataset size/feature types/interpretability, evaluation metrics, and implementation notes.',
    '5. statisticalTechniques: Recommend 4 to 6 relevant statistical and exploratory techniques (e.g., hypothesis tests, correlation/VIF analysis, survival/cohort analysis, ANOVA, chi-square, PCA, seasonal decomposition) tied to specific column names and expected insights.',
    '6. businessApplicationsAndLimitations: Detail real-world business applications, expected outcomes, concrete dataset limitations (sample size, missingness, potential selection bias, unmeasured confounders, target leakage), and ethical/fairness considerations.',
  ]
    .filter(Boolean)
    .join('\n');
}

async function generateWithRetry(
  ai: GoogleGenAI,
  prompt: string,
  maxRetries = 2
) {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction:
            'You are a Principal Data Scientist and Analytics Architect. Always reference exact column names and real statistics from the provided dataset profile. Do not invent columns that do not exist.',
          responseMimeType: 'application/json',
          responseSchema: analysisResponseSchema,
        },
      });
    } catch (error: unknown) {
      lastError = error;
      const errMsg = error instanceof Error ? error.message : String(error);
      const isTransient =
        errMsg.includes('503') ||
        errMsg.includes('500') ||
        errMsg.includes('ECONNRESET') ||
        errMsg.includes('ETIMEDOUT');
      if (!isTransient || attempt === maxRetries) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/analyze', async (req: Request, res: Response) => {
    try {
      const { profile, focusTarget, businessGoal } = req.body as {
        profile?: DatasetProfile;
        focusTarget?: string;
        businessGoal?: string;
      };

      if (!profile || !Array.isArray(profile.columns) || profile.columns.length === 0) {
        res.status(400).json({
          error: 'Invalid dataset profile. Please upload a valid CSV or Excel file with at least one column.',
        });
        return;
      }

      const ai = createAiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Gemini API key is not configured on the server. Please verify GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const prompt = buildAnalysisPrompt(profile, focusTarget, businessGoal);
      const response = await generateWithRetry(ai, prompt);
      const rawText = (response.text ?? '').trim();

      if (!rawText) {
        res.status(502).json({
          error: 'The Gemini model returned an empty analysis response. Please try again.',
        });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({ report: parsed });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unexpected server error';
      console.error('Analysis error:', error);

      if (message.includes('API_KEY_INVALID') || message.includes('400')) {
        res.status(400).json({
          error: 'The Gemini API rejected the request or API key. Check Settings > Secrets or dataset payload.',
        });
        return;
      }
      if (message.includes('PERMISSION_DENIED') || message.includes('403')) {
        res.status(403).json({
          error: 'Gemini API permission denied. Please verify your API key in Settings > Secrets.',
        });
        return;
      }
      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        res.status(429).json({
          error: 'Gemini API quota exceeded. Please wait a moment and try again, or upgrade your API tier.',
        });
        return;
      }
      res.status(500).json({
        error: `Failed to generate AI analytics advisory: ${message}`,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
