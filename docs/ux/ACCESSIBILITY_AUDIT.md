# Accessibility Audit

Status: **partial source review and browser baseline only**. WCAG 2.2 AA
conformance is not claimed.

| Area | Observation | Action / status |
|---|---|---|
| Keyboard focus | Shared Button suppressed default outline | Added global and component focus-visible treatment |
| Navigation | Sidebar and bottom navigation use native buttons | Added explicit focus style to navigation buttons |
| Forms | Login labels are visible; browser flagged missing password autocomplete | Add autocomplete and form-wide validation audit next |
| Colour | Status pills generally pair text with colour | Verify contrast and no-colour-only semantics per page |
| Responsive | Login/dashboard captured at 1440px and 390px | Test remaining screens, zoom, and long names |
| Tables | Many independent table implementations | Audit headers, keyboard controls, and responsive overflow |
| Dialogs | Several modal patterns exist | Audit trap, close, return focus, and Escape behavior |
| Language | Only supervisor attendance consumes language state | Do not claim localisation; define i18n approach later |
| Error recovery | Async errors are inconsistent | Standardise contextual error/retry behavior |

## Next checks

1. Keyboard-only worker onboarding, assignment, attendance, quotation, and
   invoice walkthroughs.
2. 200% zoom, mobile landscape, tablet, and long Marathi/Hindi text tests.
3. Automated axe scan and manual screen-reader labels after database setup.
4. Contrast verification for all status/action combinations.

