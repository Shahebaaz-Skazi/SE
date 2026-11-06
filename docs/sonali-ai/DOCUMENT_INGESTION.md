# Document Ingestion

## Implemented

`POST /api/ai/conversations/:id/attachments` accepts up to five files, 10 MB each, after authentication and conversation ownership validation. Allowed types are PDF, JPG/JPEG, PNG, DOCX, XLSX, CSV, TXT, and EML. Extension, MIME declaration, and basic signature/text integrity are checked. Files receive opaque UUID storage keys under private storage and are never mounted as public static assets.

`GET /api/ai/documents/:id/download` checks conversation ownership before streaming a file. The daily conversation cleanup removes related private files.

## Deliberately not implemented

No malware scanner, isolated parser worker, OCR, macro parsing, DOCX/XLSX extraction, or external OCR transfer is enabled. Uploaded document content is untrusted and is not sent to the LLM in this slice.
