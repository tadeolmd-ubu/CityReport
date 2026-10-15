import { useColorScheme } from "nativewind";

/**
 * Manual light/dark toggle backed by NativeWind.
 *
 * On web this adds/removes the `dark` class on the document root; on native it
 * uses `Appearance.setColorScheme`. This is why we must NOT call
 * `Appearance.setColorScheme` directly: it is unavailable on react-native-web.
 */
export function useColorSchemeToggle() {
  const { colorScheme, setColorScheme, toggleColorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  return { colorScheme, isDark, setColorScheme, toggleColorScheme };
}
