// src/config/syncrolumDesignSystem.ts
//
// Syncrolum design system — single source of truth for the brand.
//
// Rules of the road (follow these in every new component):
//   1. Palette: only the colors in SYNCROLUM_TOKENS.colors are legitimate.
//      Legacy Tailwind blue / teal / emerald classes are silently
//      rewritten to the charter by `src/app/globals.css` — they still
//      work, but NEW components should pick from here.
//   2. Radius scale: 24px (card shells), 20px (strategic panels), 12px
//      (controls: buttons/inputs), 10px (pills/badges). No arbitrary
//      values — that's why the preset classes below are tied to these.
//   3. Elevation: `shadow-2xs` on controls, `shadow-cta` on the signature
//      green CTA (green-tinted), `shadow-soft` on cards, `shadow-dark`
//      on dark panels. Never `shadow-lg/-xl/-2xl` from raw Tailwind.
//   4. Typography: Inter sans for body, JetBrains Mono for eyebrows and
//      microcopy. Eyebrow labels are ALWAYS mono-uppercase-tracked —
//      use LABEL_CLASSES.eyebrow, not a hand-rolled class.
//   5. The dark strategic panel ships via PANEL_CLASSES.strategic + its
//      inline style (radial-gradient dot pattern). Do not reinvent it.
//
// When pasting a design mockup, swap raw hex values to these tokens
// before merging — the charter loses coherence the moment one page
// bakes a new teal in.
export const SYNCROLUM_TOKENS = {
  colors: {
    // Surfaces
    canvasIvory: '#F4F1EA',
    ivorySubtle: '#EAE5DC',
    surfaceWhite: '#FFFFFF',
    surfaceIvorySoft: '#FAF8F4',
    darkPanel: '#0E1512',
    darkPanelElevated: '#151F1B',

    // Signature green (CTA, accents, success surfaces)
    signatureGreen: '#1FD67A',
    signatureGreenHover: '#19BE6B',
    signatureGreenTint: 'rgba(31, 214, 122, 0.14)',
    signatureGreenText: '#0B5D35',

    // Ink (text + strong borders)
    textPrimary: '#0E1512',
    textSecondary: '#4A5550',
    textMuted: '#6E7A74',
    textPlaceholder: '#9AA6A0',
    textOnDark: '#F4F1EA',
    textOnDarkMuted: '#9AA6A0',

    // Borders
    borderIvory: '#E3DDD2',
    borderDark: '#1F2B26',

    // State colors (kept light-touch — the charter is voluntarily
    // monochrome-with-green; use these only for destructive/warning
    // surfaces where red/amber are semantically required).
    danger: '#DC2626',
    dangerSurface: '#FEF2F2',
    dangerBorder: '#FCA5A5',
    warning: '#D97706',
    warningSurface: '#FFFBEB',
    warningBorder: '#FCD34D',
  },
  fonts: {
    sans: 'Inter, system-ui, -apple-system, sans-serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
  },
  radii: {
    card: '24px',
    panel: '20px',
    control: '12px',
    pill: '10px',
    full: '9999px',
  },
  shadows: {
    xs: '0 1px 2px rgba(14,21,18,0.04)',
    soft: '0 8px 24px -8px rgba(14,21,18,0.06)',
    cta: '0 8px 20px -6px rgba(31,214,122,0.55)',
    dark: '0 18px 40px -16px rgba(14,21,18,0.28)',
  },
} as const;

// ───────────────────────────────────────────────────────────────────────
// BUTTONS
// ───────────────────────────────────────────────────────────────────────
export const BUTTON_CLASSES = {
  primary:
    // Signature green CTA — the ONE call to action on a view. A page
    // with two primaries is a design bug; promote one to secondary.
    'inline-flex items-center justify-center gap-2 h-11 px-5 rounded-[12px] bg-[#1FD67A] hover:bg-[#19BE6B] text-[#0E1512] text-[13px] font-bold shadow-[0_8px_20px_-6px_rgba(31,214,122,0.55)] transition-all focus:outline-none focus:ring-2 focus:ring-[#1FD67A]/40 disabled:opacity-50 disabled:cursor-not-allowed',
  secondary:
    // White pill on ivory — for OAuth, "Cancel", "Export", anything
    // supporting but not decision-closing.
    'inline-flex items-center justify-center gap-2 h-11 px-5 rounded-[12px] bg-white hover:bg-[#FAF8F4] text-[#0E1512] text-[13px] font-semibold border border-[#E3DDD2] shadow-[0_1px_2px_rgba(14,21,18,0.04)] transition-colors focus:outline-none focus:ring-2 focus:ring-[#0E1512]/15 disabled:opacity-50',
  ghost:
    // Transparent — tertiary links, "Back", in-table row actions.
    'inline-flex items-center justify-center gap-2 h-11 px-4 rounded-[12px] bg-transparent hover:bg-[#EAE5DC]/60 text-[#4A5550] hover:text-[#0E1512] text-[13px] font-medium transition-colors',
  destructive:
    // Red-on-ivory — delete, revoke, unlink. Needs a confirmation step.
    'inline-flex items-center justify-center gap-2 h-11 px-5 rounded-[12px] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] text-[13px] font-semibold border border-[#FCA5A5] transition-colors',
  darkPanel:
    // Reversed CTA used inside a dark strategic panel. Signature green
    // stays the same, text stays ink-on-green — the only difference is
    // we drop the ambient shadow because the dark panel already carries
    // its own elevation.
    'inline-flex items-center justify-center gap-2 h-11 px-5 rounded-[12px] bg-[#1FD67A] hover:bg-[#19BE6B] text-[#0E1512] text-[13px] font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-[#1FD67A]/60 disabled:opacity-50',
} as const;

// ───────────────────────────────────────────────────────────────────────
// INPUTS
// ───────────────────────────────────────────────────────────────────────
export const INPUT_CLASSES = {
  // Baseline text input — pair with a mono-eyebrow label and (optional)
  // a leading Lucide icon positioned `absolute start-3.5 top-1/2 -translate-y-1/2`.
  base: 'w-full h-11 px-3.5 rounded-[12px] bg-white border border-[#E3DDD2] text-[13px] text-[#0E1512] placeholder:text-[#9AA6A0] focus:outline-none focus:border-[#0E1512] transition-colors disabled:bg-[#FAF8F4] disabled:text-[#6E7A74]',
  // With a leading icon slot — add `ps-10` on top of base.
  withLeadingIcon:
    'w-full h-11 ps-10 pe-3.5 rounded-[12px] bg-white border border-[#E3DDD2] text-[13px] text-[#0E1512] placeholder:text-[#9AA6A0] focus:outline-none focus:border-[#0E1512] transition-colors',
  // With a trailing icon slot (e.g. show-password toggle).
  withTrailingIcon:
    'w-full h-11 ps-10 pe-10 rounded-[12px] bg-white border border-[#E3DDD2] text-[13px] text-[#0E1512] placeholder:text-[#9AA6A0] focus:outline-none focus:border-[#0E1512] transition-colors',
  // Multiline — same visual language, auto-grows.
  textarea:
    'w-full min-h-[96px] px-3.5 py-3 rounded-[12px] bg-white border border-[#E3DDD2] text-[13px] text-[#0E1512] placeholder:text-[#9AA6A0] focus:outline-none focus:border-[#0E1512] transition-colors resize-y',
  // Select — avoid the native chevron; pair with a lucide ChevronDown.
  select:
    'w-full h-11 px-3.5 pr-10 rounded-[12px] bg-white border border-[#E3DDD2] text-[13px] text-[#0E1512] focus:outline-none focus:border-[#0E1512] transition-colors appearance-none',
} as const;

// ───────────────────────────────────────────────────────────────────────
// LABELS & HELPER TEXT
// ───────────────────────────────────────────────────────────────────────
export const LABEL_CLASSES = {
  // Mono-uppercase eyebrow above every form field.
  eyebrow: 'block text-[10px] font-mono font-semibold uppercase tracking-widest text-[#4A5550]',
  // Inline label for radio / checkbox rows.
  inline: 'text-[13px] text-[#0E1512] font-medium',
  // Helper text under an input (success / neutral tone).
  helper: 'text-[11px] text-[#6E7A74] mt-1.5',
  // Helper text in error state.
  error: 'text-[11px] text-[#DC2626] mt-1.5 font-medium',
} as const;

// ───────────────────────────────────────────────────────────────────────
// CARDS & SURFACES
// ───────────────────────────────────────────────────────────────────────
export const CARD_CLASSES = {
  // Baseline white card on an ivory shell.
  base: 'bg-white rounded-[16px] border border-[#E3DDD2] shadow-[0_1px_2px_rgba(14,21,18,0.04)]',
  // Elevated card (dashboards, data KPIs).
  elevated:
    'bg-white rounded-[16px] border border-[#E3DDD2] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]',
  // The outer ivory shell that wraps a 2-column auth or marketing layout
  // (matches the pasted charter: F9F7F2 + 24px radius).
  shell:
    'bg-[#F9F7F2] rounded-[24px] border border-[#E3DDD2] shadow-[0_24px_60px_-20px_rgba(14,21,18,0.12)]',
  // Elevated ivory tint (section containers inside a page).
  muted: 'bg-[#FAF8F4] rounded-[16px] border border-[#E3DDD2]',
} as const;

// ───────────────────────────────────────────────────────────────────────
// PILLS & BADGES
// ───────────────────────────────────────────────────────────────────────
export const PILL_CLASSES = {
  // Mono-uppercase status pill in signature green tint.
  signature:
    'inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#1FD67A]/35 bg-[#1FD67A]/10 text-[#0B5D35] font-mono text-[10px] font-semibold tracking-wider uppercase',
  // Neutral ink-on-ivory pill (metadata, categories).
  neutral:
    'inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#E3DDD2] bg-white text-[#4A5550] font-mono text-[10px] font-semibold tracking-wider uppercase',
  // On a dark strategic panel.
  onDark:
    'inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#1FD67A]/35 bg-[#1FD67A]/10 text-[#1FD67A] font-mono text-[10px] font-semibold tracking-wider uppercase',
  // Danger — delete pending, admin audit warnings.
  danger:
    'inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#FCA5A5] bg-[#FEF2F2] text-[#DC2626] font-mono text-[10px] font-semibold tracking-wider uppercase',
  // Warning — queued, pending moderation, half-ready.
  warning:
    'inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#FCD34D] bg-[#FFFBEB] text-[#D97706] font-mono text-[10px] font-semibold tracking-wider uppercase',
} as const;

// ───────────────────────────────────────────────────────────────────────
// DARK STRATEGIC PANEL (the right-hand side of the auth split view)
// ───────────────────────────────────────────────────────────────────────
export const PANEL_CLASSES = {
  // Wrap this on a <section> + spread `panelStrategicStyle` via `style=`
  // for the radial-gradient dot pattern that is baked into the charter.
  strategic:
    'rounded-[20px] bg-[#0E1512] text-[#F4F1EA] p-6 sm:p-8 lg:p-10 relative overflow-hidden',
} as const;

/**
 * Inline style payload for PANEL_CLASSES.strategic — the radial-gradient
 * dot pattern (20px grid, 6% white opacity). Keep it as a style object
 * rather than a plain class because Tailwind cannot express a 20px-step
 * radial-gradient without arbitrary-value explosion.
 */
export const panelStrategicStyle: React.CSSProperties = {
  backgroundImage: 'radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)',
  backgroundSize: '20px 20px',
};

// ───────────────────────────────────────────────────────────────────────
// SHELLS (page-level containers)
// ───────────────────────────────────────────────────────────────────────
export const SHELL_CLASSES = {
  // The ivory canvas — apply at the root of every public/auth/app page
  // that is not already inside a dashboard shell.
  page: 'min-h-screen bg-[#F4F1EA] text-[#0E1512]',
  // Centered content column inside a page (marketing, legal, onboarding).
  contentColumn: 'mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8 py-10 lg:py-14',
  // Two-column split (auth, feature showcase) — pair with CARD_CLASSES.shell.
  splitGrid:
    'w-full max-w-[1060px] p-4 sm:p-6 lg:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch',
} as const;

// ───────────────────────────────────────────────────────────────────────
// Convenience re-export: a compact helper to apply `BUTTON_CLASSES` with
// optional `className` composition — kept here (not a separate `utils`
// module) so a single import covers 95% of charter needs.
// ───────────────────────────────────────────────────────────────────────
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}
