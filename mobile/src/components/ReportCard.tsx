import { Image } from "expo-image";
import { MapPin } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import type { Report } from "@/core/types";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/StatusBadge";
import { useAppTheme } from "@/theme/useAppTheme";

/** Location label helper (shows coordinates when present). */
function locationLabel(report: Report): string | null {
  if (report.latitude == null || report.longitude == null) return null;
  return `${report.latitude.toFixed(4)}, ${report.longitude.toFixed(4)}`;
}

type ReportCardProps = {
  report: Report;
  onPress?: () => void;
  /** Extra classes for the card surface (e.g. grid sizing). */
  className?: string;
};

/** Reusable report list item with thumbnail, status and description. */
export function ReportCard({ report, onPress, className }: ReportCardProps) {
  const { colors } = useAppTheme();
  const coords = locationLabel(report);

  return (
    <Pressable onPress={onPress} disabled={!onPress} className="flex-1">
      <Card className={`flex-row gap-3.5 p-3.5 ${className || ""}`}>
        <Image
          source={{ uri: report.photoUrl }}
          className="h-16 w-16 rounded-xl bg-surface-muted md:h-20 md:w-20"
          contentFit="cover"
          transition={150}
        />
        <View className="flex-1 gap-1.5">
          <View className="flex-row items-center justify-between">
            <StatusBadge status={report.status} />
            <Text className="text-text-muted text-[11px]">
              {new Date(report.createdAt).toLocaleDateString()}
            </Text>
          </View>
          <Text className="text-text text-sm leading-5" numberOfLines={2}>
            {report.description}
          </Text>
          {coords ? (
            <View className="flex-row items-center gap-1">
              <MapPin size={11} color={colors.textMuted} />
              <Text className="text-text-muted text-[11px]">{coords}</Text>
            </View>
          ) : null}
        </View>
      </Card>
    </Pressable>
  );
}
