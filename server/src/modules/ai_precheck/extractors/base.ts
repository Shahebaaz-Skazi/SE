// ============================================================================
// AI EXTRACTION PROVIDER BASE INTERFACE
// Enables switching between local heuristic OCR parsing, Gemini API, or custom LLM
// without changing business validation logic or frontend components.
// ============================================================================

import {
  PoliceCertificateExtractedFields,
  MedicalCertificateExtractedFields,
  ExtractedFieldItem,
} from '../types';

export interface AiExtractionProvider {
  readonly providerId: string;
  readonly providerName: string;
  readonly isAvailable: boolean;

  extractPoliceCertificate(
    text: string,
    rawBuffer?: Buffer
  ): Promise<PoliceCertificateExtractedFields>;

  extractMedicalCertificate(
    text: string,
    rawBuffer?: Buffer
  ): Promise<MedicalCertificateExtractedFields>;

  extractGenericDocument(
    text: string,
    docType: string,
    rawBuffer?: Buffer
  ): Promise<Record<string, ExtractedFieldItem<any>>>;
}
