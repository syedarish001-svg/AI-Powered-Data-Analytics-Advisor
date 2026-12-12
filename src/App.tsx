import { useRef, useState } from 'react';
import { Download, RefreshCw, Upload, FileSpreadsheet, RotateCcw } from 'lucide-react';
import { DatasetProfilingView } from './components/DatasetProfilingView';
import { AdvisorReportView } from './components/AdvisorReportView';
import { UploadDropzone } from './components/UploadDropzone';
import {
  parseCsvText,
  parseDatasetFile,
  type SampleDatasetSpec,
} from './utils/datasetParser';
import { buildMarkdownReport, triggerFileDownload } from './utils/reportExport';
import type { AdvisorReport, DatasetProfile } from './types/analytics';

export default function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [activeFile, setActiveFile] = useState<File | null>(null);
  const [profile, setProfile] = useState<DatasetProfile | null>(null);
  const [report, setReport] = useState<AdvisorReport | null>(null);

  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);

  const [focusTarget, setFocusTarget] = useState('');
  const [businessGoal, setBusinessGoal] = useState('');

  const runAiAnalysis = async (
    datasetProfile: DatasetProfile,
    targetOverride?: string,
    goalOverride?: string
  ) => {
    setIsAnalyzing(true);
    setAnalyzeError(null);
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile: datasetProfile,
          focusTarget: (targetOverride ?? focusTarget) || undefined,
          businessGoal: (goalOverride ?? businessGoal).trim() || undefined,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || `Analysis failed with status ${response.status}`);
      }
      setReport(payload.report as AdvisorReport);
    } catch (err: unknown) {
      setAnalyzeError(
        err instanceof Error ? err.message : 'Unable to reach the AI analysis service.'
      );
      setReport(null);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFileUpload = async (file: File, sheetName?: string) => {
    setIsParsing(true);
    setParseError(null);
    setReport(null);
    setAnalyzeError(null);
    try {
      const parsed = await parseDatasetFile(file, sheetName);
      setActiveFile(file);
      setProfile(parsed);
      setFocusTarget('');
      setIsParsing(false);
      await runAiAnalysis(parsed, '', businessGoal);
    } catch (err: unknown) {
      setParseError(err instanceof Error ? err.message : 'Failed to parse file.');
      setIsParsing(false);
    }
  };

  const handleSampleLoad = async (sample: SampleDatasetSpec) => {
    setIsParsing(true);
    setParseError(null);
    setReport(null);
    setAnalyzeError(null);
    try {
      const byteSize = new Blob([sample.csvContent]).size;
      const parsed = await parseCsvText(sample.csvContent, sample.fileName, byteSize);
      setActiveFile(null);
      setProfile(parsed);
      setFocusTarget('');
      setIsParsing(false);
      await runAiAnalysis(parsed, '', '');
    } catch (err: unknown) {
      setParseError(err instanceof Error ? err.message : 'Failed to load sample dataset.');
      setIsParsing(false);
    }
  };

  const handleSheetChange = async (sheetName: string) => {
    if (!activeFile) return;
    await handleFileUpload(activeFile, sheetName);
  };

  const handleReset = () => {
    setActiveFile(null);
    setProfile(null);
    setReport(null);
    setParseError(null);
    setAnalyzeError(null);
    setFocusTarget('');
    setBusinessGoal('');
  };

  const handleExportMarkdown = () => {
    if (!profile || !report) return;
    const md = buildMarkdownReport(profile, report);
    const baseName = profile.fileName.replace(/\.[^.]+$/, '');
    triggerFileDownload(md, `${baseName}_analytics_advisory.md`, 'text/markdown;charset=utf-8');
  };

  const handleExportJson = () => {
    if (!profile || !report) return;
    const baseName = profile.fileName.replace(/\.[^.]+$/, '');
    const bundle = JSON.stringify({ profile, report }, null, 2);
    triggerFileDownload(bundle, `${baseName}_analytics_advisory.json`, 'application/json');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,.xlsx,.xls"
        className="hidden"
        onChange={(e) => {
          const files = e.target.files;
          if (files && files.length > 0) {
            handleFileUpload(files[0]);
          }
          e.target.value = '';
        }}
      />

      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-6 py-3.5">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={handleReset}
            className="text-left text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            AI-Powered Data Analytics Advisor
          </button>

          {/* Zone 2: 4 single-line text navigation links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a
              href={profile ? '#dataset-profile' : '#sample-datasets'}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {profile ? 'Dataset Profile' : 'Sample Datasets'}
            </a>
            <a
              href={profile ? '#section-quality' : '#advisory-stages'}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Data Quality
            </a>
            <a
              href={profile ? '#section-algorithms' : '#advisory-stages'}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              ML Modeling
            </a>
            <a
              href={profile ? '#section-business' : '#advisory-stages'}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Business Impact
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              <Upload className="h-3.5 w-3.5" />
              {profile ? 'Upload New File' : 'Upload Dataset'}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {!profile ? (
          <UploadDropzone
            onFileSelected={(file) => handleFileUpload(file)}
            onSampleSelected={handleSampleLoad}
            isParsing={isParsing}
            error={parseError}
          />
        ) : (
          <div className="mx-auto max-w-[1440px] px-6 py-8">
            <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
              {/* Left Sidebar (260px on desktop) */}
              <aside className="w-full shrink-0 space-y-6 lg:sticky lg:top-20 lg:w-64">
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <FileSpreadsheet className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900" title={profile.fileName}>
                        {profile.fileName}
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                        {profile.rowCount.toLocaleString()} rows · {profile.columnCount} cols
                      </p>
                    </div>
                  </div>

                  {profile.availableSheets && profile.availableSheets.length > 1 && (
                    <div className="border-t border-slate-100 pt-3">
                      <label
                        htmlFor="sheet-select"
                        className="block text-xs font-medium text-slate-600"
                      >
                        Excel Worksheet
                      </label>
                      <select
                        id="sheet-select"
                        value={profile.sheetName}
                        onChange={(e) => handleSheetChange(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-700 focus:bg-white focus:outline-none"
                      >
                        {profile.availableSheets.map((sheet) => (
                          <option key={sheet} value={sheet}>
                            {sheet}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="border-t border-slate-100 pt-3 space-y-2.5">
                    <div>
                      <label
                        htmlFor="focus-target"
                        className="block text-xs font-medium text-slate-600"
                      >
                        Target Column (Optional)
                      </label>
                      <select
                        id="focus-target"
                        value={focusTarget}
                        onChange={(e) => setFocusTarget(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-700 focus:bg-white focus:outline-none"
                      >
                        <option value="">Auto-detect targets</option>
                        {profile.columns.map((col) => (
                          <option key={col.name} value={col.name}>
                            {col.name} ({col.inferredType})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="business-goal"
                        className="block text-xs font-medium text-slate-600"
                      >
                        Business Context (Optional)
                      </label>
                      <input
                        id="business-goal"
                        type="text"
                        value={businessGoal}
                        onChange={(e) => setBusinessGoal(e.target.value)}
                        placeholder="e.g. Reduce Q4 churn"
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:bg-white focus:outline-none"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={isAnalyzing}
                      onClick={() => runAiAnalysis(profile)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-3 py-2 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${isAnalyzing ? 'animate-spin' : ''}`} />
                      {isAnalyzing ? 'Analyzing...' : 'Re-run AI Analysis'}
                    </button>
                  </div>
                </div>

                <nav
                  aria-label="Report Sections"
                  className="rounded-xl border border-slate-200 bg-white p-3 space-y-1"
                >
                  {[
                    { href: '#dataset-profile', label: 'Dataset Overview & Table' },
                    { href: '#section-quality', label: '01. Quality & Preprocessing' },
                    { href: '#section-objectives', label: '02. Analytical Objectives' },
                    { href: '#section-algorithms', label: '03. Ranked Algorithms' },
                    { href: '#section-best-fit', label: '04. Best Fit per Objective' },
                    { href: '#section-statistics', label: '05. Statistical Techniques' },
                    { href: '#section-business', label: '06. Business Applications' },
                  ].map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      className="block rounded-lg px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                    >
                      {item.label}
                    </a>
                  ))}
                </nav>

                {report && (
                  <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                    <p className="text-xs font-semibold text-slate-700">Export Advisory</p>
                    <button
                      type="button"
                      onClick={handleExportMarkdown}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download Markdown
                    </button>
                    <button
                      type="button"
                      onClick={handleExportJson}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download JSON
                    </button>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Clear Dataset
                    </button>
                  </div>
                )}
              </aside>

              {/* Main Workspace Content */}
              <div className="min-w-0 flex-1 space-y-12">
                <DatasetProfilingView profile={profile} />
                <AdvisorReportView
                  report={report}
                  isLoading={isAnalyzing}
                  error={analyzeError}
                  onRetry={() => runAiAnalysis(profile)}
                />
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
