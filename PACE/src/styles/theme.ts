import { useStore } from '../stores/useStore';
import { colors } from './colors';

export interface Theme {
    background: string;
    surface: string;
    surfaceHighlight: string;
    textPrimary: string;
    textSecondary: string;
    textTertiary: string;
    border: string;
    primary: string;
    primaryLight: string;
    secondary: string;
    success: string;
    warning: string;
    error: string;
    glass: {
        background: string;
        border: string;
    };
    shadow: string;
}

export const lightTheme: Theme = {
    background: colors.gray[50],
    surface: colors.white,
    surfaceHighlight: colors.gray[100],
    textPrimary: colors.gray[900],
    textSecondary: colors.gray[600],
    textTertiary: colors.gray[400],
    border: colors.gray[200],
    primary: colors.blue[500],
    primaryLight: colors.blue[50],
    secondary: colors.cyan[500],
    success: colors.green[500],
    warning: colors.orange[500],
    error: colors.red[500],
    glass: {
        background: 'rgba(255, 255, 255, 0.8)',
        border: 'rgba(255, 255, 255, 0.5)',
    },
    shadow: colors.black,
};

export const darkTheme: Theme = {
    background: colors.gray[900],
    surface: colors.gray[800],
    surfaceHighlight: colors.gray[700],
    textPrimary: colors.gray[50],
    textSecondary: colors.gray[300],
    textTertiary: colors.gray[500],
    border: colors.gray[700],
    primary: colors.blue[400],
    primaryLight: 'rgba(59, 130, 246, 0.2)',
    secondary: colors.cyan[400],
    success: colors.green[500],
    warning: colors.orange[500],
    error: colors.red[500],
    glass: {
        background: 'rgba(31, 41, 55, 0.8)',
        border: 'rgba(255, 255, 255, 0.1)',
    },
    shadow: colors.black,
};

export const useTheme = () => {
    const { darkMode } = useStore();
    return darkMode ? darkTheme : lightTheme;
};
