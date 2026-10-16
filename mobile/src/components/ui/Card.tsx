import type { ViewProps } from "react-native";
import { View } from "react-native";

type CardProps = ViewProps & {
  className?: string;
  /** Adds a subtle elevation; useful for floating cards. */
  elevated?: boolean;
};

/** Surface container with border and optional elevation. */
export function Card({ className, elevated, children, ...props }: CardProps) {
  return (
    <View
      className={`rounded-2xl border border-border bg-surface p-4 md:p-5 ${
        elevated ? "shadow-sm" : ""
      } ${className || ""}`}
      {...props}
    >
      {children}
    </View>
  );
}
