import { Moon, Sun } from "lucide-react-native";
import { Pressable } from "react-native";

import { useColorSchemeToggle } from "@/theme/useColorSchemeToggle";

/**
 * Light/dark toggle. Uses NativeWind's `toggleColorScheme`, which is safe on
 * web (toggles the `dark` class) and native (Appearance.setColorScheme).
 */
export function ThemeToggle() {
  const { isDark, toggleColorScheme } = useColorSchemeToggle();
  const color = isDark ? "#F5F5F5" : "#1F1F1F";

  return (
    <Pressable
      onPress={toggleColorScheme}
      accessibilityRole="button"
      accessibilityLabel="Toggle dark mode"
      className="h-10 w-10 items-center justify-center rounded-full border border-border bg-surface"
    >
      {isDark ? <Sun size={18} color={color} /> : <Moon size={18} color={color} />}
    </Pressable>
  );
}
