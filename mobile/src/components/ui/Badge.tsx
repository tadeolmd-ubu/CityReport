import { Text, View } from "react-native";
import type { ViewProps } from "react-native";

type Tone = "neutral" | "primary" | "secondary" | "success" | "warning" | "danger";

type BadgeProps = ViewProps & {
  label: string;
  tone?: Tone;
  className?: string;
};

const TONES: Record<Tone, string> = {
  neutral: "bg-surface-muted",
  primary: "bg-primary",
  secondary: "bg-secondary",
  success: "bg-success/15",
  warning: "bg-warning/15",
  danger: "bg-danger/15",
};

const TEXT_TONES: Record<Tone, string> = {
  neutral: "text-text-muted",
  primary: "text-primary-foreground",
  secondary: "text-secondary-foreground",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
};

/** Small status pill. */
export function Badge({ label, tone = "neutral", className, ...props }: BadgeProps) {
  return (
    <View
      className={`self-start rounded-full px-2.5 py-1 ${TONES[tone]} ${
        className || ""
      }`}
      {...props}
    >
      <Text className={`text-[11px] font-bold tracking-wide ${TEXT_TONES[tone]}`}>
        {label}
      </Text>
    </View>
  );
}
