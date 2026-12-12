import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type {
  CellValue,
  ColumnProfile,
  DatasetProfile,
  InferredColumnType,
  NumericStats,
} from '../types/analytics';

const MISSING_TOKENS = new Set([
  '',
  'na',
  'n/a',
  'null',
  'none',
  'nan',
  'undefined',
  'nil',
  '#n/a',
  '#na',
]);

function isMissingValue(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === 'number') return Number.isNaN(val);
  if (typeof val === 'string') {
    const trimmed = val.trim().toLowerCase();
    return MISSING_TOKENS.has(trimmed);
  }
  return false;
}

function normalizeCellValue(val: unknown): CellValue {
  if (isMissingValue(val)) return null;
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) return null;
    const iso = val.toISOString();
    return iso.endsWith('T00:00:00.000Z') ? iso.slice(0, 10) : iso.slice(0, 19).replace('T', ' ');
  }
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  if (typeof val === 'string') return val.trim();
  return String(val).trim();
}

function isBooleanString(str: string): boolean {
  const lower = str.toLowerCase();
  return lower === 'true' || lower === 'false' || lower === 'yes' || lower === 'no';
}

function parseStrictNumber(val: CellValue): number | null {
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  if (typeof val !== 'string') return null;
  const cleaned = val.replace(/[$,%\s]/g, '').replace(/,/g, '');
  if (!cleaned || !/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(cleaned)) {
    return null;
  }
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function isLikelyDatetime(str: string): boolean {
  if (str.length < 6 || str.length > 40) return false;
  if (/^\d+(\.\d+)?$/.test(str)) return false;
  const datePattern =
    /^(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4}|[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{2,4})/;
  if (!datePattern.test(str)) return false;
  const parsed = Date.parse(str);
  return !Number.isNaN(parsed);
}

function computeNumericStats(nums: number[]): NumericStats {
  const sorted = [...nums].sort((a, b) => a - b);
  const n = sorted.length;
  const min = sorted[0];
  const max = sorted[n - 1];
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const mean = sum / n;
  const mid = Math.floor(n / 2);
  const median = n % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
  const variance = sorted.reduce((acc, v) => acc + (v - mean) ** 2, 0) / n;
  const stdDev = Math.sqrt(variance);

  return {
    min: Number(min.toFixed(4)),
    max: Number(max.toFixed(4)),
    mean: Number(mean.toFixed(4)),
    median: Number(median.toFixed(4)),
    stdDev: Number(stdDev.toFixed(4)),
  };
}

function deduplicateHeaders(rawHeaders: string[]): string[] {
  const seen = new Map<string, number>();
  return rawHeaders.map((header, idx) => {
    const base = header.trim() || `Column_${idx + 1}`;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base} (${count + 1})`;
  });
}

function profileMatrix(
  headers: string[],
  rows: CellValue[][],
  meta: {
    fileName: string;
    fileSizeBytes: number;
    fileType: 'csv' | 'xlsx';
    sheetName?: string;
    availableSheets?: string[];
  }
): DatasetProfile {
  const cleanHeaders = deduplicateHeaders(headers);
  const rowCount = rows.length;
  const columnCount = cleanHeaders.length;

  let totalMissingCells = 0;
  const rowFingerprints = new Set<string>();
  let duplicateRowCount = 0;

  for (let r = 0; r < rowCount; r++) {
    const row = rows[r];
    const fpParts: string[] = [];
    for (let c = 0; c < columnCount; c++) {
      const val = row[c] ?? null;
      if (val === null) totalMissingCells++;
      fpParts.push(val === null ? '\0' : String(val));
    }
    const fingerprint = fpParts.join('\u001f');
    if (rowFingerprints.has(fingerprint)) {
      duplicateRowCount++;
    } else {
      rowFingerprints.add(fingerprint);
    }
  }

  const columns: ColumnProfile[] = cleanHeaders.map((name, colIdx) => {
    const nonNullValues: CellValue[] = [];
    const valueCounts = new Map<string, number>();

    for (let r = 0; r < rowCount; r++) {
      const val = rows[r][colIdx] ?? null;
      if (val !== null) {
        nonNullValues.push(val);
        const key = String(val);
        valueCounts.set(key, (valueCounts.get(key) ?? 0) + 1);
      }
    }

    const nonNullCount = nonNullValues.length;
    const missingCount = rowCount - nonNullCount;
    const missingPercent = rowCount > 0 ? Number(((missingCount / rowCount) * 100).toFixed(1)) : 0;
    const uniqueCount = valueCounts.size;

    const sampleValues: string[] = [];
    for (const key of valueCounts.keys()) {
      sampleValues.push(key);
      if (sampleValues.length >= 6) break;
    }

    let inferredType: InferredColumnType = 'empty';
    let numericStats: NumericStats | undefined;

    if (nonNullCount > 0) {
      let boolMatches = 0;
      let dateMatches = 0;
      const parsedNumbers: number[] = [];
      let allIntegers = true;

      for (const val of nonNullValues) {
        if (typeof val === 'boolean' || (typeof val === 'string' && isBooleanString(val))) {
          boolMatches++;
        }
        const num = parseStrictNumber(val);
        if (num !== null) {
          parsedNumbers.push(num);
          if (!Number.isInteger(num)) {
            allIntegers = false;
          }
        } else if (typeof val === 'string' && isLikelyDatetime(val)) {
          dateMatches++;
        }
      }

      const ratioThreshold = 0.9;
      if (boolMatches / nonNullCount >= ratioThreshold) {
        inferredType = 'boolean';
      } else if (parsedNumbers.length / nonNullCount >= ratioThreshold) {
        inferredType = allIntegers ? 'integer' : 'numeric';
        numericStats = computeNumericStats(parsedNumbers);
      } else if (dateMatches / nonNullCount >= ratioThreshold) {
        inferredType = 'datetime';
      } else {
        const avgLength =
          nonNullValues.reduce<number>((acc, v) => acc + String(v).length, 0) / nonNullCount;
        const uniquenessRatio = uniqueCount / nonNullCount;
        if (uniqueCount <= 35 || (uniquenessRatio < 0.35 && avgLength < 40)) {
          inferredType = 'categorical';
        } else if (avgLength >= 36) {
          inferredType = 'text';
        } else {
          inferredType = 'categorical';
        }
      }
    }

    const topValues = Array.from(valueCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([value, count]) => ({ value, count }));

    return {
      name,
      inferredType,
      nonNullCount,
      missingCount,
      missingPercent,
      uniqueCount,
      sampleValues,
      numericStats,
      topValues,
    };
  });

  const totalCells = rowCount * columnCount;
  const overallMissingPercent =
    totalCells > 0 ? Number(((totalMissingCells / totalCells) * 100).toFixed(2)) : 0;

  const previewLimit = Math.min(rowCount, 150);
  const previewRows: Record<string, CellValue>[] = [];
  for (let r = 0; r < previewLimit; r++) {
    const record: Record<string, CellValue> = {};
    for (let c = 0; c < columnCount; c++) {
      record[cleanHeaders[c]] = rows[r][c] ?? null;
    }
    previewRows.push(record);
  }

  return {
    fileName: meta.fileName,
    fileSizeBytes: meta.fileSizeBytes,
    fileType: meta.fileType,
    sheetName: meta.sheetName,
    availableSheets: meta.availableSheets,
    rowCount,
    columnCount,
    totalMissingCells,
    overallMissingPercent,
    duplicateRowCount,
    columns,
    previewRows,
  };
}

function trimEmptyRows(rawRows: unknown[][]): { headers: string[]; rows: CellValue[][] } {
  const nonEmptyRows = rawRows.filter((row) =>
    Array.isArray(row) && row.some((cell) => !isMissingValue(cell))
  );

  if (nonEmptyRows.length === 0) {
    throw new Error('The uploaded file does not contain any tabular rows.');
  }

  const headerRow = nonEmptyRows[0];
  const width = headerRow.length;
  const headers = Array.from({ length: width }, (_, idx) => {
    const val = headerRow[idx];
    return val === null || val === undefined ? '' : String(val).trim();
  });

  const dataRows: CellValue[][] = [];
  for (let i = 1; i < nonEmptyRows.length; i++) {
    const source = nonEmptyRows[i];
    const normalizedRow: CellValue[] = new Array(width);
    let hasValue = false;
    for (let c = 0; c < width; c++) {
      const cell = normalizeCellValue(source[c]);
      normalizedRow[c] = cell;
      if (cell !== null) hasValue = true;
    }
    if (hasValue) {
      dataRows.push(normalizedRow);
    }
  }

  if (dataRows.length === 0) {
    throw new Error('The file contains headers but no data rows.');
  }

  return { headers, rows: dataRows };
}

export async function parseCsvText(
  text: string,
  fileName: string,
  fileSizeBytes: number
): Promise<DatasetProfile> {
  return new Promise((resolve, reject) => {
    Papa.parse<unknown[]>(text, {
      header: false,
      skipEmptyLines: 'greedy',
      complete: (results) => {
        try {
          if (results.errors.length > 0 && results.data.length === 0) {
            reject(new Error(results.errors[0].message || 'Failed to parse CSV file.'));
            return;
          }
          const { headers, rows } = trimEmptyRows(results.data);
          resolve(
            profileMatrix(headers, rows, {
              fileName,
              fileSizeBytes,
              fileType: 'csv',
            })
          );
        } catch (err) {
          reject(err instanceof Error ? err : new Error('Failed to profile CSV dataset.'));
        }
      },
      error: (err: Error) => {
        reject(new Error(`CSV parse error: ${err.message}`));
      },
    });
  });
}

export async function parseDatasetFile(file: File, targetSheet?: string): Promise<DatasetProfile> {
  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith('.csv')) {
    const text = await file.text();
    return parseCsvText(text, file.name, file.size);
  }

  if (lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls')) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
    const sheetNames = workbook.SheetNames;
    if (!sheetNames || sheetNames.length === 0) {
      throw new Error('The Excel workbook has no worksheets.');
    }

    const activeSheetName =
      targetSheet && sheetNames.includes(targetSheet) ? targetSheet : sheetNames[0];
    const worksheet = workbook.Sheets[activeSheetName];
    const rawMatrix = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
      header: 1,
      defval: null,
      blankrows: false,
    });

    const { headers, rows } = trimEmptyRows(rawMatrix);
    return profileMatrix(headers, rows, {
      fileName: file.name,
      fileSizeBytes: file.size,
      fileType: 'xlsx',
      sheetName: activeSheetName,
      availableSheets: sheetNames,
    });
  }

  throw new Error('Unsupported file format. Please upload a .csv or .xlsx file.');
}

export interface SampleDatasetSpec {
  id: string;
  name: string;
  subtitle: string;
  fileName: string;
  csvContent: string;
}

export const SAMPLE_DATASETS: SampleDatasetSpec[] = [
  {
    id: 'saas-churn',
    name: 'SaaS Customer Churn & Usage',
    subtitle: '24 rows · 10 columns · Mixed numeric, categorical, missing values',
    fileName: 'saas_customer_churn_sample.csv',
    csvContent: `customer_id,plan_tier,tenure_months,monthly_spend_usd,weekly_active_days,support_tickets_90d,nps_score,contract_type,last_login_date,churned
CUST-1001,Enterprise,34,1250.00,6,1,9,Annual,2026-11-28,No
CUST-1002,Pro,4,149.00,2,5,4,Monthly,2026-10-14,Yes
CUST-1003,Starter,2,49.00,1,3,,Monthly,2026-10-02,Yes
CUST-1004,Enterprise,48,2400.00,7,0,10,Annual,2026-12-01,No
CUST-1005,Pro,15,199.00,5,2,8,Annual,2026-11-29,No
CUST-1006,Pro,6,149.00,2,6,3,Monthly,2026-10-19,Yes
CUST-1007,Starter,11,49.00,4,1,7,Monthly,2026-11-25,No
CUST-1008,Enterprise,26,1850.00,6,2,8,Annual,2026-11-30,No
CUST-1009,Pro,3,149.00,1,4,,Monthly,2026-09-28,Yes
CUST-1010,Starter,19,79.00,5,0,9,Annual,2026-11-27,No
CUST-1011,Pro,9,199.00,3,4,5,Monthly,2026-11-10,Yes
CUST-1012,Enterprise,41,2100.00,6,1,9,Annual,2026-12-01,No
CUST-1013,Starter,1,49.00,1,2,2,Monthly,2026-09-18,Yes
CUST-1014,Pro,22,199.00,5,1,8,Annual,2026-11-26,No
CUST-1015,Enterprise,14,1450.00,4,3,6,Annual,2026-11-19,No
CUST-1016,Pro,7,149.00,2,5,4,Monthly,2026-10-29,Yes
CUST-1017,Starter,16,79.00,4,1,,Annual,2026-11-24,No
CUST-1018,Enterprise,52,2950.00,7,0,10,Annual,2026-12-02,No
CUST-1019,Pro,5,149.00,2,7,3,Monthly,2026-10-21,Yes
CUST-1020,Starter,8,49.00,3,2,6,Monthly,2026-11-14,No
CUST-1021,Pro,29,249.00,6,1,9,Annual,2026-11-30,No
CUST-1022,Enterprise,12,1350.00,3,4,5,Annual,2026-11-05,Yes
CUST-1023,Starter,13,79.00,5,0,8,Monthly,2026-11-28,No
CUST-1024,Pro,18,199.00,4,2,7,Annual,2026-11-22,No`,
  },
  {
    id: 'retail-demand',
    name: 'Retail Inventory & Daily Revenue',
    subtitle: '20 rows · 9 columns · Time-series sales, promotion, stockout metrics',
    fileName: 'retail_daily_sales_sample.csv',
    csvContent: `date,store_region,product_category,unit_price,units_sold,promo_discount_pct,foot_traffic,stockout_flag,daily_revenue
2026-11-01,Northeast,Electronics,249.99,42,0,1180,false,10499.58
2026-11-02,Northeast,Electronics,249.99,68,15,1520,false,14449.42
2026-11-03,Midwest,Home Goods,64.50,115,10,980,false,6675.75
2026-11-04,West,Apparel,48.00,190,20,1640,false,7296.00
2026-11-05,South,Electronics,249.99,31,0,890,true,7749.69
2026-11-06,West,Apparel,48.00,145,0,,false,6960.00
2026-11-07,Northeast,Home Goods,64.50,132,15,1290,false,7236.90
2026-11-08,Midwest,Electronics,249.99,54,10,1310,false,12149.51
2026-11-09,South,Apparel,48.00,210,25,1820,false,7560.00
2026-11-10,West,Electronics,249.99,79,15,1690,false,16786.83
2026-11-11,Northeast,Apparel,48.00,128,0,1110,false,6144.00
2026-11-12,Midwest,Home Goods,64.50,96,0,870,true,6192.00
2026-11-13,South,Home Goods,64.50,144,20,1340,false,7430.40
2026-11-14,West,Home Goods,64.50,158,10,,false,9171.90
2026-11-15,Northeast,Electronics,249.99,85,20,1790,false,16999.32
2026-11-16,Midwest,Apparel,48.00,164,15,1420,false,6691.20
2026-11-17,South,Electronics,249.99,49,5,1050,false,11637.03
2026-11-18,West,Apparel,48.00,172,10,1510,false,7430.40
2026-11-19,Northeast,Home Goods,64.50,119,0,1090,false,7675.50
2026-11-20,Midwest,Electronics,249.99,61,10,1380,false,13724.45`,
  },
];
