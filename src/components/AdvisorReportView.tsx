import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  AlertCircle,
  Info,
  RefreshCw,
  CheckCircle2,
  ArrowUpRight,
} from 'lucide-react';
import type { AdvisorReport, DataQualityIssue } from '../types/analytics';

interface AdvisorReportViewProps {
  report: AdvisorReport | null;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

type SeverityFilter = 'All' | 'High' | 'Medium' | 'Low';

function SeverityLabel({ severity }: { severity: DataQualityIssue['severity'] }) {
  if (severity === 'High') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 whitespace-nowrap">
        <AlertCircle className="h-3.5 w-3.5 text-red-600" />
        High severity
      </span>
    );
  }
  if (severity === 'Medium') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
        <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
        Medium severity
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap">
      <Info className="h-3.5 w-3.5 text-slate-500" />
      Low severity
    </span>
  );
}

export function AdvisorReportView({
  report,
  isLoading,
  error,
  onRetry,
}: AdvisorReportViewProps) {
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('All');

  const filteredIssues = useMemo(() => {
    if (!report) return [];
    if (severityFilter === 'All') return report.dataQualityAndPreprocessing;
    return report.dataQualityAndPreprocessing.filter((i) => i.severity === severityFilter);
  }, [report, severityFilter]);

  if (isLoading) {
    return (
      <section aria-busy="true" className="space-y-8">
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="h-5 w-64 animate-pulse rounded bg-slate-200" />
              <div className="h-4 w-96 max-w-full animate-pulse rounded bg-slate-100" />
            </div>
            <span className="text-xs font-medium text-blue-700">
              Analyzing schema and statistics...
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-3">
            <div className="h-24 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-24 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-24 animate-pulse rounded-lg bg-slate-100" />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="h-5 w-72 animate-pulse rounded bg-slate-200" />
          <div className="space-y-3">
            <div className="h-14 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-14 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-14 animate-pulse rounded-lg bg-slate-100" />
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section
        role="alert"
        className="rounded-xl border border-red-200 bg-white p-6 space-y-4"
      >
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-slate-900">
              AI Advisory Generation Failed
            </h3>
            <p className="text-sm text-red-700">{error}</p>
          </div>
        </div>
        <div>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry Analysis
          </button>
        </div>
      </section>
    );
  }

  if (!report) {
    return null;
  }

  return (
    <div className="space-y-12">
      {/* Executive Dataset Readiness Summary */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
          <h2 className="text-lg font-semibold text-slate-900">
            AI Advisory Summary
          </h2>
          <span className="text-xs font-medium text-slate-500">
            Inferred Domain: {report.datasetSummary.domain}
          </span>
        </div>
        <p className="text-sm leading-relaxed text-slate-700">
          {report.datasetSummary.overview}
        </p>
        <div className="border-t border-slate-100 pt-3">
          <p className="text-xs font-semibold text-slate-700">Modeling Readiness Assessment</p>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            {report.datasetSummary.readinessAssessment}
          </p>
        </div>
      </section>

      {/* 01. Data Quality Issues & Preprocessing Requirements */}
      <section id="section-quality" className="space-y-4 scroll-mt-24">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              01. Data Quality Issues & Preprocessing Requirements
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Diagnostic audit of missingness, feature distributions, cardinality, and remediation steps
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(['All', 'High', 'Medium', 'Low'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setSeverityFilter(level)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  severityFilter === level
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {filteredIssues.length === 0 ? (
            <div className="p-6 text-sm text-slate-500">
              No issues recorded under the {severityFilter} severity filter.
            </div>
          ) : (
            filteredIssues.map((item, idx) => (
              <div key={`${item.issue}-${idx}`} className="p-5 space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <h3 className="text-base font-semibold text-slate-900">{item.issue}</h3>
                  <SeverityLabel severity={item.severity} />
                </div>

                <div className="text-xs text-slate-500">
                  <span className="font-medium text-slate-700">Affected Columns: </span>
                  <span className="font-mono text-slate-700">
                    {item.affectedColumns.length > 0
                      ? item.affectedColumns.join(' · ')
                      : 'Dataset-wide'}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 pt-1 md:grid-cols-2">
                  <div>
                    <p className="text-xs font-medium text-slate-500">Analytical Impact</p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-700">{item.impact}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      Recommended Preprocessing Step
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-800">
                      {item.preprocessingStep}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* 02. Analytical Objectives with Target & Input Variables */}
      <section id="section-objectives" className="space-y-4 scroll-mt-24">
        <div className="border-b border-slate-200 pb-3">
          <h2 className="text-xl font-semibold text-slate-900">
            02. Analytical Objectives & Variable Mapping
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Candidate modeling tasks derived from available target and predictor columns
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {report.analyticalObjectives.map((obj, idx) => (
            <article
              key={`${obj.title}-${idx}`}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-xs font-medium text-blue-700">{obj.problemType}</span>
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    Objective {idx + 1}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-slate-900">{obj.title}</h3>
                <p className="text-sm leading-relaxed text-slate-600">{obj.businessQuestion}</p>
              </div>

              <div className="space-y-2.5 border-t border-slate-100 pt-3 text-xs">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-medium text-slate-500">Target Variable</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {obj.targetVariable}
                  </span>
                </div>
                <div>
                  <span className="font-medium text-slate-500">Input Variables: </span>
                  <span className="font-mono text-slate-700">
                    {obj.inputVariables.join(' · ')}
                  </span>
                </div>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-medium text-slate-500">Success Metric</span>
                  <span className="font-medium text-slate-800">{obj.successMetric}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 03. Ranked Machine Learning Algorithms */}
      <section id="section-algorithms" className="space-y-4 scroll-mt-24">
        <div className="border-b border-slate-200 pb-3">
          <h2 className="text-xl font-semibold text-slate-900">
            03. Ranked Machine Learning Algorithms
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Algorithms ordered by dataset fit, feature-type compatibility, sample efficiency, and noise resilience
          </p>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="w-16 px-4 py-3 text-right">Rank</th>
                <th className="px-4 py-3">Algorithm & Family</th>
                <th className="w-36 px-4 py-3 text-right">Suitability</th>
                <th className="px-4 py-3">Strengths & Limitations</th>
                <th className="px-4 py-3">Data Requirements</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {report.rankedAlgorithms.map((alg) => (
                <tr key={`${alg.rank}-${alg.algorithmName}`} className="align-top hover:bg-slate-50/60">
                  <td className="px-4 py-4 text-right font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    #{alg.rank}
                  </td>
                  <td className="px-4 py-4 min-w-[200px]">
                    <p className="font-semibold text-slate-900">{alg.algorithmName}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{alg.category}</p>
                    {alg.applicableObjectives.length > 0 && (
                      <p className="mt-2 text-xs text-slate-600">
                        <span className="font-medium text-slate-700">Fits: </span>
                        {alg.applicableObjectives.join(' · ')}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-4 text-right tabular-nums">
                    <div className="inline-flex flex-col items-end gap-1.5">
                      <span className="font-mono text-sm font-semibold text-slate-900">
                        {alg.suitabilityScore} / 100
                      </span>
                      <span className="h-1.5 w-20 overflow-hidden rounded-xs bg-slate-100">
                        <span
                          className="block h-full bg-blue-700"
                          style={{ width: `${Math.min(100, Math.max(0, alg.suitabilityScore))}%` }}
                        />
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-4 min-w-[280px] space-y-2 text-xs">
                    <div>
                      <span className="font-semibold text-emerald-700">Strengths: </span>
                      <span className="text-slate-700">{alg.strengths.join('; ')}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-amber-700">Limitations: </span>
                      <span className="text-slate-600">{alg.limitations.join('; ')}</span>
                    </div>
                  </td>
                  <td className="px-4 py-4 min-w-[200px] text-xs leading-relaxed text-slate-600">
                    {alg.dataRequirements}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 04. Best Algorithm for Each Objective with Justification */}
      <section id="section-best-fit" className="space-y-4 scroll-mt-24">
        <div className="border-b border-slate-200 pb-3">
          <h2 className="text-xl font-semibold text-slate-900">
            04. Best Algorithm per Objective & Justification
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Primary model selection, backup baseline, evaluation metrics, and rationale per task
          </p>
        </div>

        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {report.bestAlgorithmPerObjective.map((item, idx) => (
            <div key={`${item.objectiveTitle}-${idx}`} className="p-6 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500">
                    Target: <span className="font-mono text-slate-800">{item.targetVariable}</span>
                  </p>
                  <h3 className="mt-0.5 text-base font-semibold text-slate-900">
                    {item.objectiveTitle}
                  </h3>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">Recommended Algorithm</p>
                  <p className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700">
                    <CheckCircle2 className="h-4 w-4 text-blue-700" />
                    {item.recommendedAlgorithm}
                  </p>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-slate-700">{item.justification}</p>

              <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-3 text-xs md:grid-cols-3">
                <div>
                  <span className="font-medium text-slate-500">Alternative Baseline</span>
                  <p className="mt-1 font-medium text-slate-900">{item.alternativeAlgorithm}</p>
                </div>
                <div>
                  <span className="font-medium text-slate-500">Evaluation Metrics</span>
                  <p className="mt-1 font-mono text-slate-800">
                    {item.evaluationMetrics.join(' · ')}
                  </p>
                </div>
                <div>
                  <span className="font-medium text-slate-500">Implementation Notes</span>
                  <p className="mt-1 text-slate-700 leading-relaxed">{item.implementationNotes}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 05. Relevant Statistical & Analytical Techniques */}
      <section id="section-statistics" className="space-y-4 scroll-mt-24">
        <div className="border-b border-slate-200 pb-3">
          <h2 className="text-xl font-semibold text-slate-900">
            05. Statistical & Analytical Techniques
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Complementary inferential, diagnostic, and exploratory methods for this schema
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {report.statisticalTechniques.map((tech, idx) => (
            <div
              key={`${tech.techniqueName}-${idx}`}
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
            >
              <h3 className="text-base font-semibold text-slate-900">{tech.techniqueName}</h3>
              <p className="text-sm leading-relaxed text-slate-700">{tech.purpose}</p>
              <div className="border-t border-slate-100 pt-3 space-y-1.5 text-xs">
                <div>
                  <span className="font-medium text-slate-500">Applicable Columns: </span>
                  <span className="font-mono text-slate-800">
                    {tech.applicableColumns.join(' · ')}
                  </span>
                </div>
                <div>
                  <span className="font-medium text-slate-500">Expected Insight: </span>
                  <span className="text-slate-700">{tech.expectedInsight}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 06. Business Applications, Expected Outcomes & Limitations */}
      <section id="section-business" className="space-y-4 scroll-mt-24">
        <div className="border-b border-slate-200 pb-3">
          <h2 className="text-xl font-semibold text-slate-900">
            06. Business Applications, Expected Outcomes & Limitations
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Decision workflows, measurable business value, structural limitations, and risk guardrails
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/50">
              <h3 className="text-sm font-semibold text-slate-900">
                Operational Business Applications
              </h3>
            </div>
            {report.businessApplicationsAndLimitations.applications.map((app, idx) => (
              <div key={`${app.useCase}-${idx}`} className="p-5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-semibold text-slate-900">{app.useCase}</h4>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400" />
                </div>
                <p className="text-xs text-slate-500">
                  Primary Stakeholders: <span className="text-slate-700">{app.stakeholders}</span>
                </p>
                <p className="text-sm leading-relaxed text-slate-700">{app.expectedOutcome}</p>
              </div>
            ))}
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">Expected Outcomes</h3>
              <ul className="space-y-2 text-sm text-slate-700 list-disc pl-4">
                {report.businessApplicationsAndLimitations.expectedOutcomes.map((item, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Dataset & Modeling Limitations
              </h3>
              <ul className="space-y-2 text-sm text-slate-700 list-disc pl-4">
                {report.businessApplicationsAndLimitations.datasetLimitations.map((item, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Ethical, Bias & Governance Considerations
              </h3>
              <ul className="space-y-2 text-sm text-slate-700 list-disc pl-4">
                {report.businessApplicationsAndLimitations.ethicalAndBiasConsiderations.map(
                  (item, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {item}
                    </li>
                  )
                )}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
