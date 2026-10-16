import { router } from "expo-router";
import { LogOut } from "lucide-react-native";
import { Pressable, Text } from "react-native";

import { clearSession } from "@/session/auth";
import { useAppTheme } from "@/theme/useAppTheme";

type LogoutButtonProps = {
  /** "icon" para el header móvil, "row" para el sidebar de escritorio. */
  variant?: "icon" | "row";
};

/**
 * Cerrar sesión: borra el token/usuario de AsyncStorage y vuelve a /login.
 * Vive en el chrome de la app (header móvil y sidebar de escritorio) para que
 * los tres roles puedan salir de su sesión.
 */
export function LogoutButton({ variant = "icon" }: LogoutButtonProps) {
  const { colors } = useAppTheme();

  async function onPress() {
    await clearSession();
    router.replace("/login");
  }

  if (variant === "row") {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel="Cerrar sesión"
        className="flex-row items-center gap-3 rounded-xl border border-border bg-surface px-3 py-2.5"
      >
        <LogOut size={18} color={colors.textMuted} />
        <Text className="text-sm font-semibold text-text">Cerrar sesión</Text>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Cerrar sesión"
      className="h-11 w-11 items-center justify-center rounded-full border border-border bg-surface"
    >
      <LogOut size={18} color={colors.textMuted} />
    </Pressable>
  );
}
