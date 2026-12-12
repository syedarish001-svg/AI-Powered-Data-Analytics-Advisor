import { useRef, useState } from 'react';
import { FileSpreadsheet, Upload, ArrowRight, AlertCircle } from 'lucide-react';
import { SAMPLE_DATASETS, type SampleDatasetSpec } from '../utils/datasetParser';

interface UploadDropzoneProps {
  onFileSelected: (file: File) => void;
  onSampleSelected: (sample: SampleDatasetSpec) => void;
  isParsing: boolean;
  error: string | null;
}

export function UploadDropzone({
  onFileSelected,
  onSampleSelected,
  isParsing,
  error,
}: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    onFileSelected(files[0]);
  };

  return (
    <div className="mx-auto max-w-5xl px-6 py-12 lg:py-16">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-medium tracking-wide text-slate-500">
              Tabular Profiling · Machine Learning Strategy · Statistical Advisory
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl text-balance">
              Turn raw CSV and Excel datasets into an actionable analytics blueprint
            </h1>
            <p className="text-base leading-relaxed text-slate-600 max-w-2xl">
              Upload a spreadsheet to inspect schema structure, missing values, and summary statistics
              instantly in your browser, then generate a structured Gemini advisory covering data
              cleaning, ranked algorithms, and business applications.
            </p>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFiles(e.dataTransfer.files);
            }}
            className={`rounded-xl border border-dashed bg-white p-8 transition-colors ${
              isDragging
                ? 'border-blue-700 bg-blue-50/40'
                : 'border-slate-300 hover:border-slate-400'
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              className="hidden"
              onChange={(e) => {
                handleFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <div className="flex flex-col items-start gap-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
                <Upload className="h-5 w-5" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-lg font-semibold text-slate-900">
                  Drop your CSV or Excel (.xlsx) file here
                </h2>
                <p className="text-sm text-slate-500">
                  Multi-sheet Excel workbooks and RFC-compliant CSV files supported · Parsed locally
                  before AI schema analysis
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  disabled={isParsing}
                  onClick={() => inputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  {isParsing ? 'Parsing Dataset...' : 'Select CSV or Excel File'}
                </button>
                <span className="text-xs text-slate-500 font-mono">.csv · .xlsx · .xls</span>
              </div>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50/60 p-4 text-sm text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <div>
                <p className="font-medium text-red-900">Unable to load dataset</p>
                <p className="mt-0.5 text-red-700">{error}</p>
              </div>
            </div>
          )}

          <div id="sample-datasets" className="space-y-3 pt-2">
            <h3 className="text-xs font-semibold tracking-wide text-slate-500">
              Or start immediately with a sample dataset
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {SAMPLE_DATASETS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  disabled={isParsing}
                  onClick={() => onSampleSelected(sample)}
                  className="group flex flex-col items-start justify-between rounded-lg border border-slate-200 bg-white p-4 text-left transition-colors hover:border-slate-300 hover:bg-slate-50/70 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-blue-700 cursor-pointer"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <span>{sample.name}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-700" />
                    </div>
                    <p className="text-xs text-slate-500">{sample.subtitle}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <aside id="advisory-stages" className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Six-Stage Advisory Output
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Generated dynamically from your column schema, data types, missingness, and sample rows.
            </p>
          </div>
          <ol className="space-y-4 text-sm">
            {[
              {
                num: '01.',
                title: 'Data Quality & Preprocessing',
                desc: 'Severity-rated missingness, skewness, cardinality, and leakage remediation steps.',
              },
              {
                num: '02.',
                title: 'Analytical Objectives',
                desc: 'Target and input variable mappings for supervised and unsupervised tasks.',
              },
              {
                num: '03.',
                title: 'Ranked ML Algorithms',
                desc: 'Candidate models scored by suitability, feature mix, and sample constraints.',
              },
              {
                num: '04.',
                title: 'Best Model per Objective',
                desc: 'Primary and fallback algorithm selection with justification and evaluation metrics.',
              },
              {
                num: '05.',
                title: 'Statistical Techniques',
                desc: 'Hypothesis tests, correlation audits, decomposition, and dimensionality methods.',
              },
              {
                num: '06.',
                title: 'Business Applications & Limits',
                desc: 'Operational use cases, expected outcomes, and dataset or bias constraints.',
              },
            ].map((item) => (
              <li key={item.num} className="flex items-start gap-3">
                <span className="font-mono text-xs font-semibold text-blue-700 pt-0.5 tabular-nums">
                  {item.num}
                </span>
                <div>
                  <p className="font-medium text-slate-900">{item.title}</p>
                  <p className="text-xs text-slate-500 leading-relaxed mt-0.5">{item.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </div>
  );
}
