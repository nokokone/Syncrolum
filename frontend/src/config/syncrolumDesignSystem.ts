// src/config/syncrolumDesignSystem.ts
export const SYNCROLUM_TOKENS = {
  colors: {
    canvasIvory: '#F4F1EA',
    ivorySubtle: '#EAE5DC',
    surfaceWhite: '#FFFFFF',
    surfaceIvorySoft: '#FAF8F4',
    darkPanel: '#0E1512',
    darkPanelElevated: '#151F1B',
    signatureGreen: '#1FD67A',
    signatureGreenHover: '#19BE6B',
    signatureGreenTint: 'rgba(31, 214, 122, 0.14)',
    signatureGreenText: '#0B5D35',
    textPrimary: '#0E1512',
    textSecondary: '#4A5550',
    textMuted: '#6E7A74',
    borderIvory: '#E3DDD2',
    borderDark: '#1F2B26',
  },
  fonts: {
    sans: 'Inter, system-ui, -apple-system, sans-serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
  },
} as const;

export const BUTTON_CLASSES = {
  primary:
    'inline-flex items-center justify-center gap-2 rounded-[10px] bg-[#1FD67A] hover:bg-[#19BE6B] text-[#0E1512] font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-[#1FD67A]/40 disabled:opacity-50',
  secondary:
    'inline-flex items-center justify-center gap-2 rounded-[10px] bg-white hover:bg-[#FAF8F4] text-[#0E1512] border border-[#E3DDD2] font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[#0E1512]/15',
  ghost:
    'inline-flex items-center justify-center gap-2 rounded-[10px] bg-transparent hover:bg-[#EAE5DC]/60 text-[#4A5550] hover:text-[#0E1512] font-medium transition-colors',
  destructive:
    'inline-flex items-center justify-center gap-2 rounded-[10px] bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-medium transition-colors',
} as const;
