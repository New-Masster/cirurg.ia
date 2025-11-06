import { TextStyle, ViewStyle } from 'react-native';

// Cores do tema
export const colors = {
  primary: '#5FBDFF',
  primaryLight: '#5FBDFF10',
  secondary: '#FF6B6B',
  background: '#FFFFFF',
  surface: '#F5F5F5',
  text: {
    primary: '#333333',
    secondary: '#666666',
    light: '#999999',
    white: '#FFFFFF',
  },
  border: '#E0E0E0',
  overlay: 'rgba(0, 0, 0, 0.5)',
  categories: {
    hemostasia: '#FFD700',
    traumatologia: '#9966FF',
    pneumologia: '#66B3FF',
    pinças: '#66FFB3',
  }
};

// Tipografia
export const typography = {
  fontFamily: 'Poppins',
  sizes: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
  },
  weights: {
    regular: '400' as TextStyle['fontWeight'],
    medium: '500' as TextStyle['fontWeight'],
    semibold: '600' as TextStyle['fontWeight'],
    bold: '700' as TextStyle['fontWeight'],
  }
};

// Espaçamentos
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

// Border radius
export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 20,
  xl: 25,
  full: 50,
};

// Estilos de texto globais
export const textStyles = {
  h1: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.xxl,
    fontWeight: typography.weights.bold,
    color: colors.text.primary,
  } as TextStyle,
  h2: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.semibold,
    color: colors.text.primary,
  } as TextStyle,
  h3: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.semibold,
    color: colors.text.primary,
  } as TextStyle,
  body: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.regular,
    color: colors.text.primary,
  } as TextStyle,
  bodySmall: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.regular,
    color: colors.text.secondary,
  } as TextStyle,
  caption: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.regular,
    color: colors.text.light,
  } as TextStyle,
  button: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: colors.text.white,
  } as TextStyle,
};

// Estilos de botão globais
export const buttonStyles = {
  primary: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.xl,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    alignItems: 'center' as ViewStyle['alignItems'],
    justifyContent: 'center' as ViewStyle['justifyContent'],
  } as ViewStyle,
  secondary: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    alignItems: 'center' as ViewStyle['alignItems'],
    justifyContent: 'center' as ViewStyle['justifyContent'],
    borderWidth: 1,
    borderColor: colors.border,
  } as ViewStyle,
};

// Breakpoints para responsividade
export const breakpoints = {
  small: 320,
  medium: 768,
  large: 1024,
};

// Função para obter espaçamento responsivo
export const getResponsiveSpacing = (screenWidth: number) => {
  if (screenWidth < breakpoints.medium) {
    return {
      container: spacing.md,
      section: spacing.lg,
      element: spacing.sm,
    };
  } else {
    return {
      container: spacing.xl,
      section: spacing.xxl,
      element: spacing.md,
    };
  }
};

// Função para obter tamanhos responsivos
export const getResponsiveSizes = (screenWidth: number) => {
  if (screenWidth < breakpoints.medium) {
    return {
      buttonHeight: 44,
      buttonMinWidth: 80,
      modalMaxHeight: 0.85,
    };
  } else {
    return {
      buttonHeight: 48,
      buttonMinWidth: 100,
      modalMaxHeight: 0.75,
    };
  }
};

// Compatibility layer for components that expect Colors.light / Colors.dark
export const Colors = {
  light: {
    tint: colors.primary,
    background: colors.background,
    text: colors.text.primary,
    icon: '#333333',
  },
  dark: {
    tint: colors.primary,
    background: '#000000',
    text: colors.text.white,
    icon: '#FFFFFF',
  },
};

// Fonts compatibility used by some components
export const Fonts = {
  rounded: typography.fontFamily,
  mono: 'Menlo',
};
