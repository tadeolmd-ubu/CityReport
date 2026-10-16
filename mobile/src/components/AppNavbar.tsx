import { Link } from "expo-router";
import { ArrowLeft, Menu } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useAppTheme } from "@/theme/useAppTheme";

type AppNavbarProps = {
  title?: string;
  subtitle?: string;
  backHref?: string;
  action?: ReactNode;
  /** Opens the lateral (burger) menu. */
  onMenuToggle: () => void;
};

/**
 * Desktop-only top navbar (wine background). Hidden on small screens, where
 * the mobile `AppHeader` takes over.
 */
export function AppNavbar({
  title,
  subtitle,
  backHref,
  action,
  onMenuToggle,
}: AppNavbarProps) {
  const { colors } = useAppTheme();

  return (
    <View className="hidden flex-row items-center gap-4 bg-primary px-8 py-3 md:flex">
      {backHref ? (
        <Link href={backHref as never} asChild>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Volver"
            className="h-10 w-10 items-center justify-center rounded-full border border-primary-foreground/25"
          >
            <ArrowLeft size={18} color={colors.primaryForeground} />
          </Pressable>
        </Link>
      ) : null}

      {/* The logo artwork swaps by color scheme, so it gets a chip that always
          contrasts with the wine bar while keeping the logo untouched. */}
      <View className="rounded-xl bg-background p-1">
        <Logo size={28} />
      </View>
      <Text className="text-primary-foreground text-lg font-extrabold tracking-tight">
        CityReport
      </Text>

      <View className="mx-1 h-6 w-px bg-primary-foreground/25" />

      <View className="flex-1">
        {title ? (
          <Text className="text-primary-foreground text-base font-bold tracking-tight">
            {title}
          </Text>
        ) : null}
        {subtitle ? (
          <Text className="text-primary-foreground/70 text-[11px] font-semibold uppercase tracking-[0.16em]">
            {subtitle}
          </Text>
        ) : null}
      </View>

      {action}
      <ThemeToggle />
      <Pressable
        onPress={onMenuToggle}
        accessibilityRole="button"
        accessibilityLabel="Abrir menú"
        className="h-10 w-10 items-center justify-center rounded-full border border-primary-foreground/25"
      >
        <Menu size={18} color={colors.primaryForeground} />
      </Pressable>
    </View>
  );
}
