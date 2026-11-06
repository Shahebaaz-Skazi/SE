import { createHash, randomUUID } from 'crypto';
import fs from 'fs';
import path from 'path';

const PRIVATE_UPLOAD_ROOT = path.resolve(process.env.AI_DOCUMENT_STORAGE_PATH || path.join(process.cwd(), 'private_uploads', 'sonali-ai'));
const TYPES: Record<string, string[]> = {
  '.pdf': ['application/pdf'], '.jpg': ['image/jpeg'], '.jpeg': ['image/jpeg'], '.png': ['image/png'],
  '.csv': ['text/csv', 'application/csv', 'application/vnd.ms-excel'], '.txt': ['text/plain'], '.eml': ['message/rfc822', 'text/plain'],
  '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  '.xlsx': ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
};

export type AiDocumentClassification = 'PURCHASE_ORDER' | 'QUOTATION' | 'INVOICE' | 'WORKER_KYC' | 'ATTENDANCE_REGISTER' | 'MEDICAL_CERTIFICATE' | 'POLICE_VERIFICATION' | 'AGREEMENT' | 'CLIENT_CORRESPONDENCE' | 'OTHER';

function fileExtension(name: string) { return path.extname(name || '').toLowerCase(); }
function matchesSignature(buffer: Buffer, extension: string) {
  if (extension === '.pdf') return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  if (extension === '.jpg' || extension === '.jpeg') return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (extension === '.png') return buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (extension === '.docx' || extension === '.xlsx') return buffer.length >= 4 && buffer.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]));
  return !buffer.includes(0);
}

export function validateAiBusinessFile(file: Express.Multer.File) {
  const extension = fileExtension(file.originalname);
  if (!TYPES[extension]) throw new Error('Unsupported file type. Upload PDF, JPG, PNG, DOCX, XLSX, CSV, TXT, or EML business files only.');
  if (!TYPES[extension].includes(file.mimetype)) throw new Error('The file type does not match its declared format.');
  if (!matchesSignature(file.buffer, extension)) throw new Error('The uploaded file failed integrity validation for its declared format.');
  return { extension, sha256: createHash('sha256').update(file.buffer).digest('hex') };
}

export function classifyAiBusinessDocument(name: string): AiDocumentClassification {
  const text = name.toLowerCase();
  if (/purchase[ _-]?order|\bpo\b/.test(text)) return 'PURCHASE_ORDER';
  if (/quotation|quote|rfq|tender/.test(text)) return 'QUOTATION';
  if (/invoice|bill/.test(text)) return 'INVOICE';
  if (/aadhaar|aadhar|pan|kyc/.test(text)) return 'WORKER_KYC';
  if (/attendance|muster/.test(text)) return 'ATTENDANCE_REGISTER';
  if (/medical|fitness/.test(text)) return 'MEDICAL_CERTIFICATE';
  if (/police|pcc/.test(text)) return 'POLICE_VERIFICATION';
  if (/agreement|contract/.test(text)) return 'AGREEMENT';
  if (/email|mail|correspondence/.test(text)) return 'CLIENT_CORRESPONDENCE';
  return 'OTHER';
}

export async function storeAiBusinessFile(file: Express.Multer.File) {
  const { extension, sha256 } = validateAiBusinessFile(file);
  const datePath = new Date().toISOString().slice(0, 7);
  const storageKey = path.posix.join(datePath, `${randomUUID()}${extension}`);
  const destination = path.resolve(PRIVATE_UPLOAD_ROOT, storageKey);
  if (!destination.startsWith(`${PRIVATE_UPLOAD_ROOT}${path.sep}`)) throw new Error('Invalid document storage path.');
  await fs.promises.mkdir(path.dirname(destination), { recursive: true });
  await fs.promises.writeFile(destination, file.buffer, { flag: 'wx', mode: 0o600 });
  return { storageKey, destination, sha256, classification: classifyAiBusinessDocument(file.originalname) };
}

export function privateAiDocumentPath(storageKey: string) {
  const destination = path.resolve(PRIVATE_UPLOAD_ROOT, storageKey);
  if (!destination.startsWith(`${PRIVATE_UPLOAD_ROOT}${path.sep}`)) throw new Error('Invalid document storage path.');
  return destination;
}
