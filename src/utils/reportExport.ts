import type { AdvisorReport, DatasetProfile } from '../types/analytics';

export function buildMarkdownReport(profile: DatasetProfile, report: AdvisorReport): string {
  const lines: string[] = [];
  lines.push(`# AI-Powered Data Analytics Advisory Report`);
  lines.push('');
  lines.push(`- **Dataset:** ${profile.fileName}${profile.sheetName ? ` (${profile.sheetName})` : ''}`);
  lines.push(`- **Dimensions:** ${profile.rowCount.toLocaleString()} rows x ${profile.columnCount} columns`);
  lines.push(`- **Missing Cells:** ${profile.totalMissingCells.toLocaleString()} (${profile.overallMissingPercent}%)`);
  lines.push(`- **Duplicate Rows:** ${profile.duplicateRowCount.toLocaleString()}`);
  lines.push(`- **Domain:** ${report.datasetSummary.domain}`);
  lines.push('');
  lines.push(`## Executive Summary`);
  lines.push(report.datasetSummary.overview);
  lines.push('');
  lines.push(`**Readiness Assessment:** ${report.datasetSummary.readinessAssessment}`);
  lines.push('');

  lines.push(`## Column Schema & Missingness`);
  lines.push(`| Column | Type | Non-Null | Missing | Unique |`);
  lines.push(`| --- | --- | ---: | ---: | ---: |`);
  for (const col of profile.columns) {
    lines.push(
      `| ${col.name} | ${col.inferredType} | ${col.nonNullCount} | ${col.missingCount} (${col.missingPercent}%) | ${col.uniqueCount} |`
    );
  }
  lines.push('');

  lines.push(`## 1. Data Quality Issues & Preprocessing Requirements`);
  for (const item of report.dataQualityAndPreprocessing) {
    lines.push(`### [${item.severity}] ${item.issue}`);
    lines.push(`- **Affected Columns:** ${item.affectedColumns.join(', ') || 'Dataset-wide'}`);
    lines.push(`- **Impact:** ${item.impact}`);
    lines.push(`- **Preprocessing Action:** ${item.preprocessingStep}`);
    lines.push('');
  }

  lines.push(`## 2. Analytical Objectives`);
  for (const obj of report.analyticalObjectives) {
    lines.push(`### ${obj.title} (${obj.problemType})`);
    lines.push(`- **Target Variable:** ${obj.targetVariable}`);
    lines.push(`- **Input Variables:** ${obj.inputVariables.join(', ')}`);
    lines.push(`- **Business Question:** ${obj.businessQuestion}`);
    lines.push(`- **Success Metric:** ${obj.successMetric}`);
    lines.push('');
  }

  lines.push(`## 3. Ranked Machine Learning Algorithms`);
  for (const alg of report.rankedAlgorithms) {
    lines.push(`### #${alg.rank} ${alg.algorithmName} (${alg.category}) — Suitability: ${alg.suitabilityScore}/100`);
    lines.push(`- **Applicable Objectives:** ${alg.applicableObjectives.join(', ')}`);
    lines.push(`- **Strengths:** ${alg.strengths.join('; ')}`);
    lines.push(`- **Limitations:** ${alg.limitations.join('; ')}`);
    lines.push(`- **Data Requirements:** ${alg.dataRequirements}`);
    lines.push('');
  }

  lines.push(`## 4. Best Algorithm per Objective`);
  for (const best of report.bestAlgorithmPerObjective) {
    lines.push(`### ${best.objectiveTitle}`);
    lines.push(`- **Target Variable:** ${best.targetVariable}`);
    lines.push(`- **Recommended Algorithm:** ${best.recommendedAlgorithm} (Alternative: ${best.alternativeAlgorithm})`);
    lines.push(`- **Justification:** ${best.justification}`);
    lines.push(`- **Evaluation Metrics:** ${best.evaluationMetrics.join(', ')}`);
    lines.push(`- **Implementation Notes:** ${best.implementationNotes}`);
    lines.push('');
  }

  lines.push(`## 5. Relevant Statistical & Analytical Techniques`);
  for (const tech of report.statisticalTechniques) {
    lines.push(`### ${tech.techniqueName}`);
    lines.push(`- **Purpose:** ${tech.purpose}`);
    lines.push(`- **Applicable Columns:** ${tech.applicableColumns.join(', ')}`);
    lines.push(`- **Expected Insight:** ${tech.expectedInsight}`);
    lines.push('');
  }

  lines.push(`## 6. Business Applications, Expected Outcomes & Limitations`);
  lines.push(`### Business Applications`);
  for (const app of report.businessApplicationsAndLimitations.applications) {
    lines.push(`- **${app.useCase}** (Stakeholders: ${app.stakeholders}): ${app.expectedOutcome}`);
  }
  lines.push('');
  lines.push(`### Expected Outcomes`);
  for (const outcome of report.businessApplicationsAndLimitations.expectedOutcomes) {
    lines.push(`- ${outcome}`);
  }
  lines.push('');
  lines.push(`### Dataset Limitations`);
  for (const lim of report.businessApplicationsAndLimitations.datasetLimitations) {
    lines.push(`- ${lim}`);
  }
  lines.push('');
  lines.push(`### Ethical & Bias Considerations`);
  for (const eth of report.businessApplicationsAndLimitations.ethicalAndBiasConsiderations) {
    lines.push(`- ${eth}`);
  }

  return lines.join('\n');
}

export function triggerFileDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
