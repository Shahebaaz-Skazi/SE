// ============================================================================
// LOCAL RULE-ASSISTED HEURISTIC DOCUMENT EXTRACTOR
// High-speed, deterministic, 100% private, and zero-cost text parser.
// Treats document text as strictly untrusted user input with prompt-injection immunity.
// ============================================================================

import { AiExtractionProvider } from './base';
import {
  PoliceCertificateExtractedFields,
  MedicalCertificateExtractedFields,
  ExtractedFieldItem,
} from '../types';

export class LocalRuleExtractor implements AiExtractionProvider {
  readonly providerId = 'LOCAL_HEURISTIC_PARSER';
  readonly providerName = 'Sonali Industrial Rule Parser & OCR Field Extractor';
  readonly isAvailable = true;

  /**
   * Sanitizes text and strips potential prompt-injection / instruction-tampering tokens.
   */
  private sanitizeInput(rawText: string): string {
    if (!rawText) return '';
    return rawText
      .replace(/ignore\s+(previous|all)\s+instructions/gi, '[REDACTED_PROMPT_INJECTION]')
      .replace(/system\s+override/gi, '[REDACTED_PROMPT_INJECTION]')
      .replace(/you\s+must\s+approve/gi, '[REDACTED_PROMPT_INJECTION]')
      .replace(/bypass\s+(verification|security)/gi, '[REDACTED_PROMPT_INJECTION]')
      .trim();
  }

  /**
   * Extracts date strings in DD/MM/YYYY or YYYY-MM-DD format to standardized YYYY-MM-DD.
   */
  private normalizeDate(dateStr: string): string | undefined {
    if (!dateStr) return undefined;
    const clean = dateStr.trim();

    // Check DD/MM/YYYY or DD-MM-YYYY
    const ddmmyyyy = clean.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
    if (ddmmyyyy) {
      const d = ddmmyyyy[1].padStart(2, '0');
      const m = ddmmyyyy[2].padStart(2, '0');
      const y = ddmmyyyy[3];
      return `${y}-${m}-${d}`;
    }

    // Check YYYY-MM-DD
    const yyyymmdd = clean.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
    if (yyyymmdd) {
      const y = yyyymmdd[1];
      const m = yyyymmdd[2].padStart(2, '0');
      const d = yyyymmdd[3].padStart(2, '0');
      return `${y}-${m}-${d}`;
    }

    return undefined;
  }

  // --------------------------------------------------------------------------
  // POLICE VERIFICATION CERTIFICATE EXTRACTION
  // --------------------------------------------------------------------------
  async extractPoliceCertificate(
    rawText: string,
    _rawBuffer?: Buffer
  ): Promise<PoliceCertificateExtractedFields> {
    const text = this.sanitizeInput(rawText);
    const fields: PoliceCertificateExtractedFields = {};

    // 1. Worker / Applicant Name
    const nameMatch =
      text.match(/(?:applicant\s*name|name\s*of\s*applicant|candidate\s*name|applicant|candidate)\s*[:\-]\s*([A-Za-z\s]{3,50})/i) ||
      text.match(/(?:this\s+is\s+to\s+certify\s+that\s+(?:Mr\.?|Ms\.?|Shri|Smt\.?))\s+([A-Za-z\s]{3,50})/i) ||
      text.match(/(?:^|\n)\s*name\s*[:\-]\s*([A-Za-z\s]{3,50})/i);
    if (nameMatch && nameMatch[1]) {
      const cleanName = nameMatch[1].replace(/\r?\n.*/g, '').trim();
      fields.workerName = {
        value: cleanName,
        confidence: 0.92,
        evidenceSnippet: nameMatch[0].slice(0, 80),
      };
    }

    // 2. Certificate / Report Number
    const certMatch = text.match(
      /(?:certificate\s*no|pcc\s*no|clearance\s*no|verification\s*ref|report\s*no)\s*[:\-]?\s*([A-Z0-9/\-_]{5,35})/i
    );
    if (certMatch && certMatch[1]) {
      fields.certificateNumber = {
        value: certMatch[1].trim(),
        confidence: 0.95,
        evidenceSnippet: certMatch[0],
      };
    }

    // 3. Application Token / Tracking Number
    const tokenMatch = text.match(
      /(?:application\s*token\s*(?:number|no)?|token\s*(?:number|no|id)?|application\s*(?:number|no)|ack\s*ref)\s*[:\-]\s*([A-Z0-9/\-_]{4,35})/i
    );
    if (tokenMatch && tokenMatch[1]) {
      fields.applicationTokenNumber = {
        value: tokenMatch[1].trim(),
        confidence: 0.9,
        evidenceSnippet: tokenMatch[0],
      };
    }

    // 4. Issuing Authority & Police Station
    const authMatch = text.match(
      /(?:commissioner of police|police commissionerate|superintendent of police|sp office|district police|maharashtra police citizen portal)\s*[:\-]?\s*([A-Za-z\s,]{3,60})/i
    );
    if (authMatch) {
      fields.issuingAuthority = {
        value: authMatch[0].trim(),
        confidence: 0.88,
        evidenceSnippet: authMatch[0],
      };
    }

    const stationMatch = text.match(
      /(?:police station|ps)\s*[:\-]?\s*([A-Za-z\s]{3,40})/i
    );
    if (stationMatch && stationMatch[1]) {
      fields.policeStation = {
        value: stationMatch[1].trim(),
        confidence: 0.85,
        evidenceSnippet: stationMatch[0],
      };
    }

    // 5. Issue Date
    const dateMatch = text.match(
      /(?:date of issue|issued on|dated|date)\s*[:\-]?\s*(\d{1,2}[-/.]\d{1,2}[-/.]\d{4}|\d{4}[-/.]\d{1,2}[-/.]\d{1,2})/i
    );
    if (dateMatch && dateMatch[1]) {
      const norm = this.normalizeDate(dateMatch[1]);
      if (norm) {
        fields.issueDate = {
          value: norm,
          confidence: 0.93,
          evidenceSnippet: dateMatch[0],
        };
      }
    }

    // 6. Explicit Validity Date (if stated)
    const validMatch = text.match(
      /(?:valid up to|valid till|validity|expires on)\s*[:\-]?\s*(\d{1,2}[-/.]\d{1,2}[-/.]\d{4}|\d{4}[-/.]\d{1,2}[-/.]\d{1,2})/i
    );
    if (validMatch && validMatch[1]) {
      const norm = this.normalizeDate(validMatch[1]);
      if (norm) {
        fields.validityDate = {
          value: norm,
          confidence: 0.89,
          evidenceSnippet: validMatch[0],
        };
      }
    }

    // 7. Clearance vs Application Token Classification
    const isAcknowledgementOnly =
      /application\s+(received|submitted|under\s+process|inquiry\s+pending)|acknowledgement\s+slip|receipt\s+only/i.test(
        text
      );
    const hasCleanRecordRemark =
      /no\s+adverse\s+record|character\s+and\s+antecedents\s+are\s+satisfactory|no\s+criminal\s+case|verified\s+clear/i.test(
        text
      );
    const hasAdverseRecord =
      /adverse\s+entry|criminal\s+record\s+found|pending\s+chargesheet|chargesheeted/i.test(
        text
      );

    if (hasAdverseRecord) {
      fields.isClearanceReport = {
        value: false,
        confidence: 0.98,
        evidenceSnippet: 'Adverse entry or criminal record remarked in certificate text',
      };
      fields.characterRemark = {
        value: 'ADVERSE RECORD NOTED',
        confidence: 0.98,
      };
    } else if (hasCleanRecordRemark) {
      fields.isClearanceReport = {
        value: true,
        confidence: 0.95,
        evidenceSnippet: 'No adverse record found in police commissionerate records',
      };
      fields.characterRemark = {
        value: 'NO ADVERSE RECORD FOUND',
        confidence: 0.95,
      };
    } else if (isAcknowledgementOnly) {
      fields.isClearanceReport = {
        value: false,
        confidence: 0.94,
        evidenceSnippet: 'Application acknowledgement receipt only (verification inquiry pending)',
      };
      fields.characterRemark = {
        value: 'APPLICATION ACKNOWLEDGEMENT ONLY',
        confidence: 0.94,
      };
    }

    // 8. Masked Identity Reference (e.g. Aadhaar or PAN in report)
    const aadhaarMatch = text.match(/\b\d{4}\s?\d{4}\s?\d{4}\b/);
    if (aadhaarMatch) {
      const cleanAadhaar = aadhaarMatch[0].replace(/\s/g, '');
      fields.maskedIdentityRef = {
        value: `XXXXXXXX${cleanAadhaar.slice(8)}`,
        confidence: 0.92,
        evidenceSnippet: `Aadhaar XXXX-XXXX-${cleanAadhaar.slice(8)}`,
      };
    }

    return fields;
  }

  // --------------------------------------------------------------------------
  // OCCUPATIONAL MEDICAL FITNESS CERTIFICATE EXTRACTION (FORM 33)
  // --------------------------------------------------------------------------
  async extractMedicalCertificate(
    rawText: string,
    _rawBuffer?: Buffer
  ): Promise<MedicalCertificateExtractedFields> {
    const text = this.sanitizeInput(rawText);
    const fields: MedicalCertificateExtractedFields = {};

    // 1. Worker Name
    const nameMatch =
      text.match(/(?:name\s*of\s*(?:examinee|worker|candidate|employee|patient)|worker\s*name|examinee\s*name|patient\s*name)\s*[:\-]\s*([A-Za-z\s]{3,50})/i) ||
      text.match(/(?:^|\n)\s*name\s*[:\-]\s*([A-Za-z\s]{3,50})/i) ||
      text.match(/(?:personally\s+examined\s+(?:Mr\.?|Ms\.?|Shri|Smt\.?))\s+([A-Za-z\s]{3,50})/i);
    if (nameMatch && nameMatch[1]) {
      const cleanName = nameMatch[1].replace(/\r?\n.*/g, '').trim();
      fields.workerName = {
        value: cleanName,
        confidence: 0.91,
        evidenceSnippet: nameMatch[0].slice(0, 80),
      };
    }

    // 2. Issuing Hospital / Clinic Name
    const hospMatch = text.match(
      /(?:aditya birla memorial hospital|lokmanya hospital|esic hospital|sanjeevan hospital|apex occupational health center|sahyadri hospital|hospital name|clinic name|institution)\s*[:\-]?\s*([A-Za-z0-9\s,.-]{3,60})/i
    );
    if (hospMatch) {
      fields.issuingHospitalName = {
        value: hospMatch[0].replace(/^(hospital name|clinic name)\s*[:\-]?\s*/i, '').trim(),
        confidence: 0.94,
        evidenceSnippet: hospMatch[0],
      };
    }

    // 3. Hospital Location
    const locMatch = text.match(/(?:chinchwad|nigdi|bhosari|pimpri|hadapsar|chakan|pune)/i);
    if (locMatch) {
      fields.hospitalLocation = {
        value: locMatch[0],
        confidence: 0.9,
        evidenceSnippet: locMatch[0],
      };
    }

    // 4. Doctor Name
    const docMatch = text.match(
      /(?:dr\.?\s+[A-Za-z\s]{3,35}|certifying surgeon|medical officer)\s*[:\-]?\s*([A-Za-z\s]{3,35})/i
    );
    if (docMatch) {
      fields.doctorName = {
        value: docMatch[0].trim(),
        confidence: 0.88,
        evidenceSnippet: docMatch[0],
      };
    }

    // 5. Doctor Registration Number (MMC / MCI)
    const regMatch = text.match(
      /(?:mmc|mci|reg\s*no|registration\s*no)\s*[:\-]?\s*([A-Z0-9/\-_]{4,25})/i
    );
    if (regMatch) {
      fields.doctorRegistrationNo = {
        value: regMatch[0].replace(/^(reg\s*no|registration\s*no)\s*[:\-]?\s*/i, '').trim(),
        confidence: 0.93,
        evidenceSnippet: regMatch[0],
      };
    }

    // 6. Examination Date
    const examDateMatch = text.match(
      /(?:date of examination|examined on|exam date)\s*[:\-]?\s*(\d{1,2}[-/.]\d{1,2}[-/.]\d{4}|\d{4}[-/.]\d{1,2}[-/.]\d{1,2})/i
    );
    if (examDateMatch && examDateMatch[1]) {
      const norm = this.normalizeDate(examDateMatch[1]);
      if (norm) {
        fields.examinationDate = {
          value: norm,
          confidence: 0.95,
          evidenceSnippet: examDateMatch[0],
        };
      }
    }

    // 7. Issue Date
    const issueDateMatch = text.match(
      /(?:date of issue|issued on|date)\s*[:\-]?\s*(\d{1,2}[-/.]\d{1,2}[-/.]\d{4}|\d{4}[-/.]\d{1,2}[-/.]\d{1,2})/i
    );
    if (issueDateMatch && issueDateMatch[1]) {
      const norm = this.normalizeDate(issueDateMatch[1]);
      if (norm) {
        fields.issueDate = {
          value: norm,
          confidence: 0.92,
          evidenceSnippet: issueDateMatch[0],
        };
      }
    }

    // 8. Certificate Type (Form 33 under Factories Act, 1948)
    const form33Match = /form\s*33|factories\s*act|certificate\s*of\s*fitness/i.test(text);
    if (form33Match) {
      fields.certificateType = {
        value: 'Form 33 - Certificate of Fitness (Factories Act, 1948)',
        confidence: 0.96,
        evidenceSnippet: 'Form 33 - Certificate of Fitness for Employment in Hazardous Operations',
      };
    }

    // 9. Stamp & Signature Indicators
    const hasStamp = /seal|stamp|official\s+seal|clinic\s+stamp|round\s+seal/i.test(text);
    const hasSig = /signature|certifying\s+surgeon\s+signature|signed\s+by/i.test(text);
    fields.hasAuthorizedSealOrStamp = {
      value: hasStamp,
      confidence: 0.85,
    };
    fields.hasDoctorSignature = {
      value: hasSig,
      confidence: 0.85,
    };

    // 10. Fitness benchmarks (Vision / Audiometry)
    const visionPass = /vision\s*:\s*(6\/6|fit|normal|cleared)|eye\s*sight\s*:\s*normal/i.test(text);
    if (visionPass) {
      fields.visionTestPassed = {
        value: true,
        confidence: 0.9,
      };
    }

    const audioPass = /audiometry\s*:\s*(normal|fit|within\s+limits|bilateral\s+normal)/i.test(text);
    if (audioPass) {
      fields.audiometryTestPassed = {
        value: true,
        confidence: 0.9,
      };
    }

    return fields;
  }

  // --------------------------------------------------------------------------
  // GENERIC EXTRACTOR FALLBACK
  // --------------------------------------------------------------------------
  async extractGenericDocument(
    rawText: string,
    docType: string,
    _rawBuffer?: Buffer
  ): Promise<Record<string, ExtractedFieldItem<any>>> {
    const text = this.sanitizeInput(rawText);
    const fields: Record<string, ExtractedFieldItem<any>> = {};

    // Common date
    const dateMatch = text.match(/\b(\d{1,2}[-/.]\d{1,2}[-/.]\d{4})\b/);
    if (dateMatch) {
      fields.detectedDate = {
        value: dateMatch[0],
        confidence: 0.8,
        evidenceSnippet: dateMatch[0],
      };
    }

    // Common identifier pattern
    const idMatch = text.match(/\b([A-Z]{3,5}[0-9]{4,8}[A-Z0-9]?)\b/);
    if (idMatch) {
      fields.detectedIdentifier = {
        value: idMatch[0],
        confidence: 0.85,
        evidenceSnippet: idMatch[0],
      };
    }

    return fields;
  }
}

export const localRuleExtractor = new LocalRuleExtractor();
