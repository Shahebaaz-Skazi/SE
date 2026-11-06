// ============================================================================
// KYC CROSS-DOCUMENT MATCHING & DISCREPANCY ENGINE
// ============================================================================

import { FieldMismatch } from './types';

/**
 * Computes Levenshtein Distance between two strings.
 */
export function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];
  const lenA = a.length;
  const lenB = b.length;

  for (let i = 0; i <= lenA; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= lenB; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= lenA; i++) {
    for (let j = 1; j <= lenB; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1, // deletion
        matrix[i][j - 1] + 1, // insertion
        matrix[i - 1][j - 1] + cost // substitution
      );
    }
  }

  return matrix[lenA][lenB];
}

/**
 * Cleans name by removing salutations, extra spaces, special chars.
 */
export function normalizeName(name: string): string {
  if (!name) return '';
  return name
    .toLowerCase()
    .replace(/\b(shri|smt|mr|mrs|ms|kumar|kumari|dr|shree)\b/gi, '')
    .replace(/[^a-z\s]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Calculates Name Similarity (0.0 to 1.0) using Token Sort and Levenshtein similarity.
 */
export function calculateNameSimilarity(name1: string, name2: string): number {
  const norm1 = normalizeName(name1);
  const norm2 = normalizeName(name2);

  if (!norm1 || !norm2) return 0;
  if (norm1 === norm2) return 1.0;

  // Exact token match (e.g., "Ramesh Shankar Patil" vs "Patil Ramesh Shankar")
  const tokens1 = norm1.split(' ').filter(Boolean).sort().join(' ');
  const tokens2 = norm2.split(' ').filter(Boolean).sort().join(' ');
  if (tokens1 === tokens2) return 0.98;

  // Levenshtein on sorted tokens
  const maxLen = Math.max(tokens1.length, tokens2.length);
  const dist = levenshteinDistance(tokens1, tokens2);
  const similarity = Math.max(0, 1 - dist / maxLen);

  // Substring check (one name contains another as full tokens)
  const set1 = new Set(norm1.split(' ').filter(Boolean));
  const set2 = new Set(norm2.split(' ').filter(Boolean));
  const intersection = [...set1].filter(x => set2.has(x));
  const tokenOverlap = (2 * intersection.length) / (set1.size + set2.size);

  return Math.max(similarity, tokenOverlap * 0.95);
}

/**
 * Normalizes Date of Birth into YYYY-MM-DD or year-only string.
 */
export function normalizeDob(dobStr: string | null | undefined): { normalized: string; isYearOnly: boolean } {
  if (!dobStr) return { normalized: '', isYearOnly: false };

  const str = dobStr.trim();

  // If 4-digit year only
  if (/^\d{4}$/.test(str)) {
    return { normalized: str, isYearOnly: true };
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const ddmmyyyy = str.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (ddmmyyyy) {
    const day = ddmmyyyy[1].padStart(2, '0');
    const month = ddmmyyyy[2].padStart(2, '0');
    const year = ddmmyyyy[3];
    return { normalized: `${year}-${month}-${day}`, isYearOnly: false };
  }

  // YYYY-MM-DD
  const yyyymmdd = str.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (yyyymmdd) {
    const year = yyyymmdd[1];
    const month = yyyymmdd[2].padStart(2, '0');
    const day = yyyymmdd[3].padStart(2, '0');
    return { normalized: `${year}-${month}-${day}`, isYearOnly: false };
  }

  return { normalized: str, isYearOnly: false };
}

/**
 * Compares DOBs. Full match = 1.0, same birth year when one is year-only = 0.9, mismatch = 0.
 */
export function calculateDobMatch(dob1: string, dob2: string): { match: boolean; score: number; reason: string } {
  const norm1 = normalizeDob(dob1);
  const norm2 = normalizeDob(dob2);

  if (!norm1.normalized || !norm2.normalized) {
    return { match: false, score: 0, reason: 'DOB missing on one or both records' };
  }

  if (norm1.normalized === norm2.normalized) {
    return { match: true, score: 1.0, reason: 'Exact DOB match' };
  }

  const year1 = norm1.normalized.slice(0, 4);
  const year2 = norm2.normalized.slice(0, 4);

  if (year1 === year2 && (norm1.isYearOnly || norm2.isYearOnly)) {
    return { match: true, score: 0.9, reason: 'Birth year matches (one document lists Year of Birth only)' };
  }

  if (year1 === year2) {
    return { match: false, score: 0.5, reason: `Birth year (${year1}) matches but date differs (${norm1.normalized} vs ${norm2.normalized})` };
  }

  return { match: false, score: 0, reason: `DOB mismatch: ${norm1.normalized} vs ${norm2.normalized}` };
}

/**
 * Compares Gender.
 */
export function calculateGenderMatch(g1: string, g2: string): boolean {
  if (!g1 || !g2) return true; // Can't refute if absent
  const norm = (g: string) => {
    const firstChar = g.trim().toUpperCase()[0];
    return firstChar === 'M' ? 'M' : firstChar === 'F' ? 'F' : 'T';
  };
  return norm(g1) === norm(g2);
}

/**
 * Cross-document validation between Worker profile and a verified document's data.
 */
export function compareWorkerWithDocumentData(
  worker: { name: string; dob?: string; gender?: string; phone?: string },
  docFields: { name?: string; dob?: string; gender?: string; phone?: string; fatherName?: string },
  docLabel: string
): FieldMismatch[] {
  const mismatches: FieldMismatch[] = [];

  // 1. Name Check
  if (docFields.name && worker.name) {
    const sim = calculateNameSimilarity(worker.name, docFields.name);
    if (sim < 0.6) {
      mismatches.push({
        field: 'name',
        expectedValue: worker.name,
        actualValue: docFields.name,
        confidenceScore: sim,
        severity: 'CRITICAL',
        reason: `Significant name discrepancy on ${docLabel} (similarity ${(sim * 100).toFixed(0)}%). Expected "${worker.name}" but found "${docFields.name}".`,
      });
    } else if (sim < 0.85) {
      mismatches.push({
        field: 'name',
        expectedValue: worker.name,
        actualValue: docFields.name,
        confidenceScore: sim,
        severity: 'WARNING',
        reason: `Minor name variance on ${docLabel} (e.g. initials or spelling order). Expected "${worker.name}", document has "${docFields.name}".`,
      });
    }
  }

  // 2. DOB Check
  if (docFields.dob && worker.dob) {
    const dobResult = calculateDobMatch(worker.dob, docFields.dob);
    if (!dobResult.match && dobResult.score < 0.5) {
      mismatches.push({
        field: 'dob',
        expectedValue: worker.dob,
        actualValue: docFields.dob,
        confidenceScore: dobResult.score,
        severity: 'CRITICAL',
        reason: `${docLabel} DOB mismatch: ${dobResult.reason}`,
      });
    } else if (!dobResult.match && dobResult.score >= 0.5) {
      mismatches.push({
        field: 'dob',
        expectedValue: worker.dob,
        actualValue: docFields.dob,
        confidenceScore: dobResult.score,
        severity: 'WARNING',
        reason: `${docLabel} DOB minor variance: ${dobResult.reason}`,
      });
    }
  }

  // 3. Gender Check
  if (docFields.gender && worker.gender) {
    if (!calculateGenderMatch(worker.gender, docFields.gender)) {
      mismatches.push({
        field: 'gender',
        expectedValue: worker.gender,
        actualValue: docFields.gender,
        confidenceScore: 0,
        severity: 'CRITICAL',
        reason: `Gender mismatch on ${docLabel}: Worker profile indicates ${worker.gender}, but document records ${docFields.gender}.`,
      });
    }
  }

  return mismatches;
}

/**
 * Duplicate Worker Detection.
 * Scans an array of existing workers to identify potential duplicate identity records.
 */
export function checkDuplicateWorker(
  currentWorker: { id: string; name: string; phone?: string; maskedAadhaar?: string },
  existingWorkers: Array<{ id: string; name: string; phone?: string; maskedAadhaar?: string }>
): { hasDuplicate: boolean; duplicateRecord?: { id: string; name: string; reason: string; confidence: number } } {
  for (const existing of existingWorkers) {
    if (existing.id === currentWorker.id) continue;

    // 1. Same masked Aadhaar (last 4 digits + state) and similar name
    if (
      currentWorker.maskedAadhaar &&
      existing.maskedAadhaar &&
      currentWorker.maskedAadhaar === existing.maskedAadhaar &&
      currentWorker.maskedAadhaar !== 'XXXX-XXXX-XXXX'
    ) {
      const nameSim = calculateNameSimilarity(currentWorker.name, existing.name);
      if (nameSim > 0.75) {
        return {
          hasDuplicate: true,
          duplicateRecord: {
            id: existing.id,
            name: existing.name,
            reason: `Identical Aadhaar (${currentWorker.maskedAadhaar}) with matching worker name "${existing.name}" (ID: ${existing.id})`,
            confidence: 0.98,
          },
        };
      }
    }

    // 2. Identical Phone and high name similarity
    if (
      currentWorker.phone &&
      existing.phone &&
      currentWorker.phone === existing.phone &&
      currentWorker.phone.length >= 10
    ) {
      const nameSim = calculateNameSimilarity(currentWorker.name, existing.name);
      if (nameSim > 0.8) {
        return {
          hasDuplicate: true,
          duplicateRecord: {
            id: existing.id,
            name: existing.name,
            reason: `Identical phone number (${currentWorker.phone}) and high name similarity with worker "${existing.name}" (ID: ${existing.id})`,
            confidence: 0.9,
          },
        };
      }
    }
  }

  return { hasDuplicate: false };
}
