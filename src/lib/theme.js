import { colord, extend } from 'colord';
import mixPlugin from 'colord/plugins/mix';
import a11yPlugin from 'colord/plugins/a11y';

extend([mixPlugin, a11yPlugin]);

export const DEFAULT_COLOUR1 = '#166534';
export const DEFAULT_CREAM = '#FFFFFF';
export const BRAND_THEME_VERSION = 'sonali-emerald-v1';

export function isValidHex(hex) {
  if (!hex) return false;
  return /^#?([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(hex);
}

export function formatHex(hex) {
  if (!hex) return DEFAULT_COLOUR1;
  let formatted = hex;
  if (!formatted.startsWith('#')) formatted = '#' + formatted;
  if (formatted.length === 4) {
    formatted = '#' + formatted[1] + formatted[1] + formatted[2] + formatted[2] + formatted[3] + formatted[3];
  }
  return formatted.toUpperCase();
}

export function getAutoTextColor(bgColor) {
  const bg = colord(bgColor);
  const darkText = '#0f172a';
  const lightText = '#ffffff';
  return bg.contrast(darkText) >= 4.5 ? darkText : lightText;
}

export function generateThemeVariables(colour1, colour2 = DEFAULT_CREAM) {
  const primary = colord(colour1 || DEFAULT_COLOUR1);
  const rgb = primary.toRgb();
  const bg = colord(colour2 || DEFAULT_CREAM);

  const bgBase = bg.toHex();
  const surface = '#ffffff';
  const sidebar = '#ffffff';

  const primaryHover = primary.darken(0.08).toHex();
  const primarySoftTint = primary.alpha(0.12).toRgbString();
  const themeGlow = primary.alpha(0.32).toRgbString();
  const themeGlowSoft = primary.alpha(0.18).toRgbString();
  const borderSubtle = '#e2e8f0';
  const textMuted = colord('#64748b').mix(primary, 0.1).toHex();

  return {
    '--color-primary': primary.toHex(),
    '--color-primary-rgb': `${rgb.r}, ${rgb.g}, ${rgb.b}`,
    '--color-primary-hover': primaryHover,
    '--color-primary-soft': primarySoftTint,
    '--color-theme-glow': themeGlow,
    '--color-theme-glow-soft': themeGlowSoft,
    '--color-bg-base': bgBase,
    '--color-surface': surface,
    '--color-sidebar': sidebar,
    '--color-border-subtle': borderSubtle,
    '--color-text-main': '#0F172A',
    '--color-text-muted': textMuted,
    '--color-text-primary-fg': getAutoTextColor(primary.toHex()),
  };
}

export function applyThemeToDocument(variables) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  for (const [key, value] of Object.entries(variables)) {
    root.style.setProperty(key, value);
  }
}
