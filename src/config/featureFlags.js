export const workforceDirectoryLandingEnabled = import.meta.env.VITE_WORKFORCE_DIRECTORY_LANDING !== 'false';

// Reversible presentation-only navigation rollout. It changes where users enter
// existing workspaces, never their services, records, or permissions.
export const domainNavigationEnabled = import.meta.env.VITE_DOMAIN_NAVIGATION !== 'false';

// Compact grouping sits on top of the domain destinations. Turning it off
// restores the previous domain-by-domain sidebar without changing routes.
export const compactNavigationEnabled = import.meta.env.VITE_COMPACT_NAVIGATION !== 'false';
