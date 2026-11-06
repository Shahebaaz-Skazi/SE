export class LegacyPersistenceDisabledError extends Error {
  public readonly statusCode = 503;

  constructor(feature: string) {
    super(`${feature} is unavailable in production until it is migrated to PostgreSQL-backed persistence.`);
    this.name = 'LegacyPersistenceDisabledError';
  }
}

export function assertLegacyPersistenceAllowed(feature: string): void {
  if (process.env.NODE_ENV === 'production') {
    throw new LegacyPersistenceDisabledError(feature);
  }
}
