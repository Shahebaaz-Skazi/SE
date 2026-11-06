import crypto from 'crypto';

export type StatementTransaction = {
  date: string;
  amountPaise: number;
  reference: string;
  narration: string;
};

const cleanAmount = (value: unknown) => {
  const normalized = String(value ?? '').replace(/[^0-9.-]/g, '');
  const amount = Number(normalized);
  return Number.isFinite(amount) ? Math.round(Math.abs(amount) * 100) : 0;
};

const normaliseDate = (value: unknown) => {
  const raw = String(value ?? '').trim();
  if (!raw) return null;
  const direct = new Date(raw);
  if (!Number.isNaN(direct.getTime())) return direct.toISOString().slice(0, 10);
  const match = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (!match) return null;
  const [, day, month, year] = match;
  return `${year.length === 2 ? `20${year}` : year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
};

const parseCsvLine = (line: string) => {
  const values: string[] = [];
  let value = '';
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"' && line[index + 1] === '"') {
      value += '"';
      index += 1;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (character === ',' && !quoted) {
      values.push(value.trim());
      value = '';
    } else {
      value += character;
    }
  }
  values.push(value.trim());
  return values;
};

const getField = (row: Record<string, string>, aliases: string[]) => {
  const key = Object.keys(row).find(candidate => aliases.some(alias => candidate.includes(alias)));
  return key ? row[key] : '';
};

function parseCsv(text: string): StatementTransaction[] {
  const rows = text.split(/\r?\n/).filter(Boolean).map(parseCsvLine);
  if (rows.length < 2) return [];
  const headers = rows[0].map(header => header.toLowerCase().replace(/[^a-z0-9]/g, ''));
  return rows.slice(1).flatMap(values => {
    const row = Object.fromEntries(headers.map((header, index) => [header, values[index] || '']));
    const debit = getField(row, ['debit', 'withdrawal', 'paidout']);
    const genericAmount = getField(row, ['amount', 'transactionamount', 'withdrawal']);
    const amountPaise = cleanAmount(debit || genericAmount);
    const date = normaliseDate(getField(row, ['valuedate', 'transactiondate', 'date']));
    if (!date || !amountPaise) return [];
    return [{
      date,
      amountPaise,
      reference: getField(row, ['utr', 'reference', 'transactionid', 'chequeno']),
      narration: getField(row, ['narration', 'description', 'particulars', 'remarks']),
    }];
  });
}

function parseText(text: string): StatementTransaction[] {
  return text.split(/\r?\n/).flatMap(line => {
    const dateMatch = line.match(/\b(\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{4}-\d{2}-\d{2})\b/);
    const amounts = line.match(/(?:₹|INR|RS\.?\s*)?([0-9][0-9,]*\.\d{1,2}|[0-9][0-9,]*)/gi) || [];
    const amountPaise = cleanAmount(amounts.at(-1));
    const date = normaliseDate(dateMatch?.[1]);
    if (!date || !amountPaise) return [];
    const reference = line.match(/(?:UTR|REF|REFERENCE|TXN(?:\s*ID)?)[\s:#-]*([A-Z0-9/-]{6,})/i)?.[1] || '';
    return [{ date, amountPaise, reference, narration: line.trim() }];
  });
}

const parseJson = (text: string): StatementTransaction[] => {
  const parsed = JSON.parse(text);
  const rows = Array.isArray(parsed) ? parsed : parsed.transactions;
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((row: Record<string, unknown>) => {
    const date = normaliseDate(row.date || row.transactionDate || row.valueDate);
    const amountPaise = Number.isInteger(row.amountPaise) ? Number(row.amountPaise) : cleanAmount(row.amount || row.debit);
    if (!date || !amountPaise) return [];
    return [{
      date,
      amountPaise,
      reference: String(row.reference || row.utr || row.transactionId || ''),
      narration: String(row.narration || row.description || row.particulars || ''),
    }];
  });
};

async function extractWithConfiguredLocalLlm(file: Express.Multer.File, month: string): Promise<StatementTransaction[] | null> {
  const endpoint = process.env.LOCAL_LLM_STATEMENT_ENDPOINT;
  if (!endpoint) return null;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      task: 'extract_salary_payment_transactions',
      month,
      fileName: file.originalname,
      mimeType: file.mimetype,
      fileBase64: file.buffer.toString('base64'),
      requiredSchema: { transactions: [{ date: 'YYYY-MM-DD', amountPaise: 0, reference: 'UTR/reference', narration: 'statement narration' }] },
    }),
  });
  if (!response.ok) throw new Error(`Local statement extractor returned ${response.status}`);
  const payload = await response.json() as { transactions?: StatementTransaction[] };
  return parseJson(JSON.stringify(payload.transactions || []));
}

export async function extractStatementTransactions(file: Express.Multer.File, month: string) {
  const localLlmTransactions = await extractWithConfiguredLocalLlm(file, month);
  if (localLlmTransactions?.length) return { transactions: localLlmTransactions, provider: 'LOCAL_LLM' };

  const text = file.buffer.toString('utf8');
  if (file.mimetype === 'application/json' || file.originalname.toLowerCase().endsWith('.json')) {
    return { transactions: parseJson(text), provider: 'STRUCTURED_JSON' };
  }
  if (file.mimetype === 'text/csv' || file.originalname.toLowerCase().endsWith('.csv')) {
    return { transactions: parseCsv(text), provider: 'CSV_RECONCILER' };
  }
  if (file.mimetype === 'text/plain' || file.originalname.toLowerCase().endsWith('.txt')) {
    return { transactions: parseText(text), provider: 'TEXT_RECONCILER' };
  }
  throw new Error('PDF and image statements require LOCAL_LLM_STATEMENT_ENDPOINT. Upload a CSV, JSON, or text export when the local extractor is not configured.');
}

export const statementHash = (buffer: Buffer) => crypto.createHash('sha256').update(buffer).digest('hex');

export function calculateMatchConfidence(transaction: StatementTransaction, payrollLine: any) {
  const narration = transaction.narration.toLowerCase();
  const nameTokens = String(payrollLine.worker?.name || '').toLowerCase().split(/\s+/).filter(token => token.length > 2);
  const nameMatched = nameTokens.some(token => narration.includes(token));
  const phoneLastFour = String(payrollLine.worker?.phone || '').slice(-4);
  const phoneMatched = phoneLastFour.length === 4 && narration.includes(phoneLastFour);
  const exactAmount = transaction.amountPaise === payrollLine.netPay;
  return Math.min(1, (exactAmount ? 0.7 : 0) + (nameMatched ? 0.2 : 0) + (phoneMatched ? 0.1 : 0));
}
