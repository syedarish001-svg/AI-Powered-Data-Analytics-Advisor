import { useMemo, useState } from 'react';
import { Search, ChevronLeft, ChevronRight } from 'lucide-react';
import type { ColumnProfile, DatasetProfile } from '../types/analytics';

interface DatasetProfilingViewProps {
  profile: DatasetProfile;
}

type SchemaFilter = 'all' | 'numeric' | 'categorical' | 'other' | 'missing';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatTypeLabel(type: ColumnProfile['inferredType']): string {
  switch (type) {
    case 'integer':
      return 'Integer';
    case 'numeric':
      return 'Decimal';
    case 'categorical':
      return 'Categorical';
    case 'boolean':
      return 'Boolean';
    case 'datetime':
      return 'Datetime';
    case 'text':
      return 'Free Text';
    case 'empty':
      return 'All Missing';
  }
}

export function DatasetProfilingView({ profile }: DatasetProfilingViewProps) {
  const [schemaSearch, setSchemaSearch] = useState('');
  const [schemaFilter, setSchemaFilter] = useState<SchemaFilter>('all');
  const [rowSearch, setRowSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const numericColCount = useMemo(
    () =>
      profile.columns.filter(
        (c) => c.inferredType === 'numeric' || c.inferredType === 'integer'
      ).length,
    [profile.columns]
  );

  const categoricalColCount = useMemo(
    () =>
      profile.columns.filter(
        (c) => c.inferredType === 'categorical' || c.inferredType === 'boolean'
      ).length,
    [profile.columns]
  );

  const filteredColumns = useMemo(() => {
    const query = schemaSearch.trim().toLowerCase();
    return profile.columns.filter((col) => {
      if (query && !col.name.toLowerCase().includes(query)) return false;
      if (schemaFilter === 'numeric') {
        return col.inferredType === 'numeric' || col.inferredType === 'integer';
      }
      if (schemaFilter === 'categorical') {
        return col.inferredType === 'categorical' || col.inferredType === 'boolean';
      }
      if (schemaFilter === 'other') {
        return (
          col.inferredType === 'datetime' ||
          col.inferredType === 'text' ||
          col.inferredType === 'empty'
        );
      }
      if (schemaFilter === 'missing') {
        return col.missingCount > 0;
      }
      return true;
    });
  }, [profile.columns, schemaSearch, schemaFilter]);

  const filteredPreviewRows = useMemo(() => {
    const query = rowSearch.trim().toLowerCase();
    if (!query) return profile.previewRows;
    return profile.previewRows.filter((row) =>
      profile.columns.some((col) => {
        const val = row[col.name];
        return val !== null && val !== undefined && String(val).toLowerCase().includes(query);
      })
    );
  }, [profile.previewRows, profile.columns, rowSearch]);

  const totalPages = Math.max(1, Math.ceil(filteredPreviewRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = filteredPreviewRows.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  return (
    <section id="dataset-profile" className="space-y-8">
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Dataset Overview & Schema Audit
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {profile.fileName}
            {profile.sheetName ? ` · Sheet: ${profile.sheetName}` : ''} ·{' '}
            {formatBytes(profile.fileSizeBytes)}
          </p>
        </div>
        <div className="text-xs text-slate-500 tabular-nums">
          Parsed {profile.rowCount.toLocaleString()} rows across {profile.columnCount} columns
        </div>
      </div>

      {/* 4-column structural KPI strip */}
      <div className="grid grid-cols-2 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Total Rows</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {profile.rowCount.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {profile.previewRows.length < profile.rowCount
              ? `Showing first ${profile.previewRows.length} in preview`
              : 'All rows available in preview'}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Total Columns</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {profile.columnCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {numericColCount} numeric · {categoricalColCount} categorical
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Missing Values</p>
          <p
            className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${
              profile.overallMissingPercent > 10
                ? 'text-red-600'
                : profile.overallMissingPercent > 0
                ? 'text-amber-600'
                : 'text-emerald-700'
            }`}
          >
            {profile.totalMissingCells.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {profile.overallMissingPercent}% of all cells
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Duplicate Rows</p>
          <p
            className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${
              profile.duplicateRowCount > 0 ? 'text-amber-600' : 'text-slate-900'
            }`}
          >
            {profile.duplicateRowCount.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {profile.duplicateRowCount === 0
              ? 'No exact row duplicates'
              : 'Exact duplicate records detected'}
          </p>
        </div>
      </div>

      {/* Column Schema & Missingness Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Column Schema, Data Types & Missing Values
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Inferred column types, completeness ratios, cardinality, and distribution summaries
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={schemaSearch}
                onChange={(e) => setSchemaSearch(e.target.value)}
                placeholder="Filter columns..."
                aria-label="Filter columns"
                className="h-8 w-44 rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'numeric', label: 'Numeric' },
                  { id: 'categorical', label: 'Categorical' },
                  { id: 'missing', label: 'Has Missing' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSchemaFilter(tab.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    schemaFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="px-5 py-3">Column Name</th>
                <th className="px-4 py-3">Data Type</th>
                <th className="px-4 py-3 text-right">Non-Null</th>
                <th className="px-4 py-3 text-right">Missing</th>
                <th className="px-4 py-3 text-right">Unique</th>
                <th className="px-5 py-3">Summary & Sample Values</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredColumns.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-sm text-slate-500">
                    No columns match the current filter.
                  </td>
                </tr>
              ) : (
                filteredColumns.map((col) => (
                  <tr key={col.name} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-2.5 font-mono text-xs font-medium text-slate-900 whitespace-nowrap">
                      {col.name}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-700 whitespace-nowrap">
                      {formatTypeLabel(col.inferredType)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {col.nonNullCount.toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums">
                      <div className="inline-flex items-center justify-end gap-2">
                        <span
                          className={
                            col.missingPercent > 15
                              ? 'font-medium text-red-600'
                              : col.missingCount > 0
                              ? 'font-medium text-amber-700'
                              : 'text-slate-500'
                          }
                        >
                          {col.missingCount.toLocaleString()} ({col.missingPercent}%)
                        </span>
                        <span className="h-1.5 w-12 overflow-hidden rounded-xs bg-slate-100">
                          <span
                            className={`block h-full ${
                              col.missingPercent > 15
                                ? 'bg-red-600'
                                : col.missingCount > 0
                                ? 'bg-amber-500'
                                : 'bg-emerald-600'
                            }`}
                            style={{ width: `${Math.max(4, 100 - col.missingPercent)}%` }}
                          />
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {col.uniqueCount.toLocaleString()}
                    </td>
                    <td className="px-5 py-2.5 text-xs text-slate-600 max-w-md truncate">
                      {col.numericStats ? (
                        <span className="font-mono text-slate-700 tabular-nums">
                          min {col.numericStats.min} · max {col.numericStats.max} · mean{' '}
                          {col.numericStats.mean} · med {col.numericStats.median}
                        </span>
                      ) : col.sampleValues.length > 0 ? (
                        <span>{col.sampleValues.slice(0, 4).join(' · ')}</span>
                      ) : (
                        <span className="text-slate-400">No non-null values</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Data Preview Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Data Preview Table</h3>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Showing {pagedRows.length} of {filteredPreviewRows.length} preview rows (total dataset:{' '}
              {profile.rowCount.toLocaleString()} rows)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={rowSearch}
                onChange={(e) => {
                  setRowSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search preview rows..."
                aria-label="Search preview rows"
                className="h-8 w-48 rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-600 tabular-nums">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span>
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Next page"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70">
                <th className="w-12 px-4 py-2.5 font-mono text-[11px] font-medium text-slate-400 text-right">
                  #
                </th>
                {profile.columns.map((col) => (
                  <th key={col.name} className="px-4 py-2.5 whitespace-nowrap">
                    <div className="font-mono text-xs font-semibold text-slate-800">{col.name}</div>
                    <div className="text-[11px] font-normal text-slate-400">
                      {formatTypeLabel(col.inferredType)}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pagedRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={profile.columns.length + 1}
                    className="px-5 py-8 text-center text-sm text-slate-500"
                  >
                    No preview rows match your search query.
                  </td>
                </tr>
              ) : (
                pagedRows.map((row, idx) => {
                  const rowNum = (safePage - 1) * pageSize + idx + 1;
                  return (
                    <tr key={rowNum} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-2.5 text-right font-mono text-[11px] text-slate-400 tabular-nums">
                        {rowNum}
                      </td>
                      {profile.columns.map((col) => {
                        const val = row[col.name];
                        const isNumeric =
                          col.inferredType === 'numeric' || col.inferredType === 'integer';
                        return (
                          <td
                            key={col.name}
                            className={`px-4 py-2.5 max-w-[220px] truncate whitespace-nowrap ${
                              isNumeric ? 'font-mono tabular-nums text-slate-800' : 'text-slate-700'
                            }`}
                            title={val === null ? 'Missing value' : String(val)}
                          >
                            {val === null ? (
                              <span className="font-mono text-[11px] text-amber-700">null</span>
                            ) : (
                              String(val)
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
