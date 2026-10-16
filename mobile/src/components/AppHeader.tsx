import { Link } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { Logo } from "@/components/Logo";
import { LogoutButton } from "@/components/LogoutButton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useAppTheme } from "@/theme/useAppTheme";

type AppHeaderProps = {
  title: string;
  subtitle?: string;
  backHref?: string;
  action?: ReactNode;
};

/** Themed screen header: back button or logo, title/subtitle, actions. */
export function AppHeader({ title, subtitle, backHref, action }: AppHeaderProps) {
  const { colors } = useAppTheme();

  return (
    <View className="mb-5 flex-row items-center gap-3.5">
      {backHref ? (
        <Link href={backHref as never} asChild>
          <Pressable className="h-11 w-11 items-center justify-center rounded-full border border-border bg-surface">
            <ArrowLeft size={18} color={colors.primary} />
          </Pressable>
        </Link>
      ) : (
        <Logo size={42} />
      )}

      <View className="flex-1 gap-0.5">
        <Text className="text-text text-xl font-bold tracking-tight">
          {title}
        </Text>
        {subtitle ? (
          <Text className="text-text-muted text-[11px] font-semibold uppercase tracking-[0.14em]">
            {subtitle}
          </Text>
        ) : null}
      </View>

      {action}
      <ThemeToggle />
      <LogoutButton />
    </View>
  );
}
