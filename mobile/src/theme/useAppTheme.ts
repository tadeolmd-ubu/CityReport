import { useColorScheme } from "nativewind";

import { darkColors, lightColors } from "./colors";

/**
 * Theme accessor. Reads the color scheme from NativeWind so that the manual
 * light/dark toggle and the system preference are both reflected.
 */
export function useAppTheme() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const colors = isDark ? darkColors : lightColors;

  return { colorScheme, isDark, colors };
}
