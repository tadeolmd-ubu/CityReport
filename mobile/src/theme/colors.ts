/**
 * Theme tokens for the app, mirrored by the CSS variables in `global.css`.
 * Both must stay in sync: `tailwind.config.js` maps color names to these.
 *
 * Brand palette (see the redesign spec):
 *   - Fondo principal: #F4F4F6 (blanco roto)
 *   - Primario (barras, botones, navbar): #6B1D38 (vino / burdeos)
 *   - Detalles y acentos: #DA9B00 (dorado)
 * Dark mode derives from the same palette: very dark background with a
 * burgundy tint, light text, and a brighter gold as the accent.
 */
export const lightColors = {
  primary: "#6B1D38",
  primaryForeground: "#F7F3F4",
  secondary: "#DA9B00",
  secondaryForeground: "#2B1E08",
  background: "#F4F4F6",
  surface: "#FFFFFF",
  surfaceMuted: "#ECECEF",
  text: "#241E25",
  textMuted: "#6B6672",
  border: "#E3E1E6",
  success: "#1F9D55",
  warning: "#B7791F",
  danger: "#C53030",
} as const;

export const darkColors = {
  primary: "#B84A6B",
  primaryForeground: "#F7F3F4",
  secondary: "#E9B23B",
  secondaryForeground: "#1A1206",
  background: "#150F14",
  surface: "#1E161C",
  surfaceMuted: "#2A2028",
  text: "#F4F1F2",
  textMuted: "#A99FA6",
  border: "#332831",
  success: "#4EC38A",
  warning: "#F0B45E",
  danger: "#F98A8A",
} as const;

export type AppColors = typeof lightColors;
