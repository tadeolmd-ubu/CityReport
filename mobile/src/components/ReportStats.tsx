import { CheckCircle2, Clock, Loader } from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";
import { Text, View } from "react-native";

import type { Report, ReportStatus } from "@/core/types";
import { useAppTheme } from "@/theme/useAppTheme";

type StatItem = {
  key: ReportStatus;
  label: string;
  icon: LucideIcon;
  color: string;
};

/**
 * Desktop-only summary cards. Counts are derived from the already-loaded
 * reports (no extra requests).
 */
export function ReportStats({ reports }: { reports: Report[] }) {
  const { colors } = useAppTheme();

  const counts: Record<ReportStatus, number> = {
    PENDING: 0,
    ASSIGNED: 0,
    RESOLVED: 0,
  };
  for (const report of reports) counts[report.status] += 1;

  const items: StatItem[] = [
    { key: "PENDING", label: "Pendientes", icon: Clock, color: colors.secondary },
    { key: "ASSIGNED", label: "Asignados", icon: Loader, color: colors.primary },
    { key: "RESOLVED", label: "Resueltos", icon: CheckCircle2, color: colors.success },
  ];

  return (
    <View className="hidden flex-row gap-3 md:flex">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <View
            key={item.key}
            className="flex-1 rounded-2xl border border-border bg-surface p-5"
          >
            <View className="flex-row items-center justify-between">
              <Text className="text-text-muted text-[11px] font-semibold uppercase tracking-[0.14em]">
                {item.label}
              </Text>
              <Icon size={18} color={item.color} />
            </View>
            <Text className="text-text mt-3 text-3xl font-bold tracking-tight">
              {counts[item.key]}
            </Text>
            <View
              className="mt-3 h-1 w-10 rounded-full"
              style={{ backgroundColor: item.color }}
            />
          </View>
        );
      })}
    </View>
  );
}
