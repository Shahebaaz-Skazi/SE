// ============================================================================
// AI EXTRACTION PROVIDER FACTORY
// Selects the appropriate extractor based on environment configuration.
// Defaults safely to the local zero-cost heuristic parser.
// ============================================================================

import { AiExtractionProvider } from './base';
import { LocalRuleExtractor } from './localRuleExtractor';
import { GeminiExtractor } from './geminiExtractor';

export class ExtractorFactory {
  private static localProvider = new LocalRuleExtractor();
  private static geminiProvider = new GeminiExtractor();

  public static getProvider(preferredProviderId?: string): AiExtractionProvider {
    const configuredProvider =
      preferredProviderId || process.env.AI_EXTRACTION_PROVIDER || 'local';

    if (configuredProvider.toLowerCase() === 'gemini' && this.geminiProvider.isAvailable) {
      return this.geminiProvider;
    }

    return this.localProvider;
  }
}
