/**
 * Theme tokens for the app, mirrored by the CSS variables in `global.css`.
 * Both must stay in sync: `tailwind.config.js` maps color names to these.
 */
export const lightColors = {
  primary: "#7A1738",
  primaryForeground: "#F5F5F5",
  secondary: "#E5A900",
  secondaryForeground: "#1F1F1F",
  background: "#F5F5F5",
  surface: "#FFFFFF",
  surfaceMuted: "#EFEFEF",
  text: "#1F1F1F",
  textMuted: "#6B6B6B",
  border: "#E4E4E4",
  success: "#1F9D55",
  warning: "#B7791F",
  danger: "#C53030",
} as const;

export const darkColors = {
  primary: "#B7355C",
  primaryForeground: "#F5F5F5",
  secondary: "#F2B700",
  secondaryForeground: "#0F0F0F",
  background: "#0C0C0D",
  surface: "#17171A",
  surfaceMuted: "#222226",
  text: "#F5F5F5",
  textMuted: "#A9A9AE",
  border: "#2A2A2E",
  success: "#48BB78",
  warning: "#F6AD55",
  danger: "#FC8181",
} as const;

export type AppColors = typeof lightColors;
