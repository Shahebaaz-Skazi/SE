// ============================================================================
// VERIFICATION ADAPTER BASE INTERFACE
// ============================================================================

import { DocumentType, NormalizedVerificationResult } from '../types';

export interface KycVerificationRequest {
  workerId: string;
  workerProfile: {
    name: string;
    phone?: string;
    dob?: string;
    gender?: string;
  };
  inputData: {
    fileBuffer?: Buffer;
    fileMimeType?: string;
    fileName?: string;
    textInput?: string;
    accountNumber?: string;
    ifsc?: string;
    identifier?: string;
    dateOfBirth?: string;
    extraFields?: Record<string, any>;
  };
  consentRecord: {
    consentGiven: boolean;
    purpose: string;
    capturedByUserId: string;
    timestamp?: string;
  };
}

export interface VerificationAdapter {
  readonly documentType: DocumentType;
  readonly providerName: string;
  isConfigured(): boolean;
  verify(request: KycVerificationRequest): Promise<NormalizedVerificationResult>;
}
