export type InferredColumnType =
  | 'integer'
  | 'numeric'
  | 'categorical'
  | 'boolean'
  | 'datetime'
  | 'text'
  | 'empty';

export interface NumericStats {
  min: number;
  max: number;
  mean: number;
  median: number;
  stdDev: number;
}

export interface TopCategoryValue {
  value: string;
  count: number;
}

export interface ColumnProfile {
  name: string;
  inferredType: InferredColumnType;
  nonNullCount: number;
  missingCount: number;
  missingPercent: number;
  uniqueCount: number;
  sampleValues: string[];
  numericStats?: NumericStats;
  topValues?: TopCategoryValue[];
}

export type CellValue = string | number | boolean | null;

export interface DatasetProfile {
  fileName: string;
  fileSizeBytes: number;
  fileType: 'csv' | 'xlsx';
  sheetName?: string;
  availableSheets?: string[];
  rowCount: number;
  columnCount: number;
  totalMissingCells: number;
  overallMissingPercent: number;
  duplicateRowCount: number;
  columns: ColumnProfile[];
  previewRows: Record<string, CellValue>[];
}

export interface DataQualityIssue {
  issue: string;
  affectedColumns: string[];
  severity: 'High' | 'Medium' | 'Low';
  impact: string;
  preprocessingStep: string;
}

export interface AnalyticalObjective {
  title: string;
  problemType: string;
  targetVariable: string;
  inputVariables: string[];
  businessQuestion: string;
  successMetric: string;
}

export interface RankedAlgorithm {
  rank: number;
  algorithmName: string;
  category: string;
  suitabilityScore: number;
  applicableObjectives: string[];
  strengths: string[];
  limitations: string[];
  dataRequirements: string;
}

export interface BestAlgorithmSelection {
  objectiveTitle: string;
  targetVariable: string;
  recommendedAlgorithm: string;
  alternativeAlgorithm: string;
  justification: string;
  evaluationMetrics: string[];
  implementationNotes: string;
}

export interface StatisticalTechnique {
  techniqueName: string;
  purpose: string;
  applicableColumns: string[];
  expectedInsight: string;
}

export interface BusinessApplication {
  useCase: string;
  stakeholders: string;
  expectedOutcome: string;
}

export interface BusinessApplicationsAndLimitations {
  applications: BusinessApplication[];
  expectedOutcomes: string[];
  datasetLimitations: string[];
  ethicalAndBiasConsiderations: string[];
}

export interface AdvisorReport {
  datasetSummary: {
    domain: string;
    overview: string;
    readinessAssessment: string;
  };
  dataQualityAndPreprocessing: DataQualityIssue[];
  analyticalObjectives: AnalyticalObjective[];
  rankedAlgorithms: RankedAlgorithm[];
  bestAlgorithmPerObjective: BestAlgorithmSelection[];
  statisticalTechniques: StatisticalTechnique[];
  businessApplicationsAndLimitations: BusinessApplicationsAndLimitations;
}
