import { Link } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { Logo } from "@/components/Logo";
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
    <View className="mb-5 flex-row items-center gap-3">
      {backHref ? (
        <Link href={backHref as never} asChild>
          <Pressable className="h-10 w-10 items-center justify-center rounded-full border border-border bg-surface">
            <ArrowLeft size={18} color={colors.primary} />
          </Pressable>
        </Link>
      ) : (
        <Logo size={40} />
      )}

      <View className="flex-1">
        <Text className="text-text text-xl font-bold tracking-tight">
          {title}
        </Text>
        {subtitle ? (
          <Text className="text-text-muted text-xs uppercase tracking-wider">
            {subtitle}
          </Text>
        ) : null}
      </View>

      {action}
      <ThemeToggle />
    </View>
  );
}
