import { Inbox } from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";
import { Text, View } from "react-native";

import { useAppTheme } from "@/theme/useAppTheme";

type EmptyStateProps = {
  title: string;
  description?: string;
  icon?: LucideIcon;
};

/** Friendly placeholder for empty lists. */
export function EmptyState({ title, description, icon: Icon = Inbox }: EmptyStateProps) {
  const { colors } = useAppTheme();

  return (
    <View className="items-center justify-center gap-3 py-12">
      <View className="h-16 w-16 items-center justify-center rounded-full border border-border bg-surface-muted">
        <Icon size={26} color={colors.textMuted} />
      </View>
      <Text className="text-text font-semibold">{title}</Text>
      {description ? (
        <Text className="text-text-muted max-w-[260px] text-center text-sm">
          {description}
        </Text>
      ) : null}
    </View>
  );
}
