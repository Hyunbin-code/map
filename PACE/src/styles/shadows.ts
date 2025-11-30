/**
 * Shadow System
 * Soft, refined shadows matching Web App design
 */

import { ViewStyle } from 'react-native';

export const shadows = {
    // Minimal shadow for subtle depth
    sm: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.03,
        shadowRadius: 4,
        elevation: 1,
    } as ViewStyle,

    // Default shadow for cards
    md: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 16,
        elevation: 3,
    } as ViewStyle,

    // Prominent shadow for floating elements
    lg: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 24,
        elevation: 5,
    } as ViewStyle,

    // Extra large shadow for modals
    xl: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.12,
        shadowRadius: 32,
        elevation: 8,
    } as ViewStyle,

    // Hover/Press state (enhanced shadow)
    hover: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 28,
        elevation: 6,
    } as ViewStyle,
} as const;

// Border radius constants
export const borderRadius = {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    '2xl': 24,
    '3xl': 32,
    full: 9999,
} as const;

// Spacing constants (based on 4px base)
export const spacing = {
    1: 4,
    2: 8,
    3: 12,
    4: 16,
    5: 20,
    6: 24,
    8: 32,
    10: 40,
    12: 48,
    16: 64,
    20: 80,
} as const;

export type ShadowName = keyof typeof shadows;
export type BorderRadiusName = keyof typeof borderRadius;
export type SpacingName = keyof typeof spacing;
