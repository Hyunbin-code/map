/**
 * Color System - Tailwind CSS Palette
 * Ported from Real-time Navigation App-2 Web version
 */

export const colors = {
    // Cyan - Primary brand color
    cyan: {
        50: '#ECFEFF',
        100: '#CFFAFE',
        200: '#A5F3FC',
        300: '#67E8F9',
        400: '#22D3EE',
        500: '#06B6D4',
        600: '#0891B2',
        700: '#0E7490',
        800: '#155E75',
        900: '#164E63',
    },

    // Blue - Secondary brand color
    blue: {
        50: '#EFF6FF',
        100: '#DBEAFE',
        200: '#BFDBFE',
        300: '#93C5FD',
        400: '#60A5FA',
        500: '#3B82F6',
        600: '#2563EB',
        700: '#1D4ED8',
        800: '#1E40AF',
        900: '#1E3A8A',
    },

    // Gray - Neutral colors
    gray: {
        50: '#F9FAFB',
        100: '#F3F4F6',
        200: '#E5E7EB',
        300: '#D1D5DB',
        400: '#9CA3AF',
        500: '#6B7280',
        600: '#4B5563',
        700: '#374151',
        800: '#1F2937',
        900: '#111827',
    },

    // Slate - Alternative neutral
    slate: {
        50: '#F8FAFC',
        100: '#F1F5F9',
        200: '#E2E8F0',
        300: '#CBD5E1',
        400: '#94A3B8',
        500: '#64748B',
        600: '#475569',
        700: '#334155',
        800: '#1E293B',
        900: '#0F172A',
    },

    // Green - Success
    green: {
        100: '#D1FAE5',
        500: '#10B981',
        600: '#059669',
    },

    // Red - Error/Urgent
    red: {
        300: '#FCA5A5',
        500: '#EF4444',
        600: '#DC2626',
    },

    // Orange - Warning
    orange: {
        50: '#FFF7ED',
        100: '#FFEDD5',
        300: '#FDBA74',
        500: '#F97316',
        600: '#EA580C',
    },

    // Amber - Alternative warning
    amber: {
        500: '#F59E0B',
    },

    // Emerald - Alternative success
    emerald: {
        50: '#ECFDF5',
        500: '#10B981',
    },

    // Purple - Accent
    purple: {
        50: '#FAF5FF',
        100: '#F3E8FF',
        500: '#A855F7',
        600: '#9333EA',
    },

    // Yellow - Warning/Attention
    yellow: {
        600: '#CA8A04',
    },

    // Pink - Accent
    pink: {
        500: '#EC4899',
    },

    // Special colors
    white: '#FFFFFF',
    black: '#000000',
    transparent: 'transparent',

    // Glassmorphism overlays
    glass: {
        light: 'rgba(255, 255, 255, 0.7)',
        medium: 'rgba(255, 255, 255, 0.85)',
        heavy: 'rgba(255, 255, 255, 0.95)',
        dark: 'rgba(15, 23, 42, 0.6)',
    }
} as const;

// Gradient presets
export const gradients = {
    primary: [colors.cyan[500], colors.blue[500]] as const,
    background: [colors.slate[50], '#FFFFFF', '#F0F9FF'] as const, // Softer background
    badge: [colors.cyan[50], colors.blue[50]] as const,
    aiIcon: [colors.cyan[400], colors.blue[500]] as const,
    glass: ['rgba(255,255,255,0.8)', 'rgba(255,255,255,0.4)'] as const,
    navigation: [colors.blue[600], colors.cyan[600]] as const,
} as const;

// Type exports for TypeScript
export type ColorName = keyof typeof colors;
export type GradientName = keyof typeof gradients;
