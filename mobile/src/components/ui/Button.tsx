import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, Text } from "react-native";
import type { PressableProps } from "react-native";

import { useAppTheme } from "@/theme/useAppTheme";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

type ButtonProps = Omit<PressableProps, "children"> & {
  children: string;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  fullWidth?: boolean;
  icon?: ReactNode;
};

const CONTAINER: Record<Variant, string> = {
  primary: "bg-primary border border-primary",
  secondary: "bg-secondary border border-secondary",
  outline: "bg-surface border border-border",
  ghost: "bg-transparent border border-transparent",
  danger: "bg-danger border border-danger",
};

const LABEL: Record<Variant, string> = {
  primary: "text-primary-foreground",
  secondary: "text-secondary-foreground",
  outline: "text-text",
  ghost: "text-primary",
  danger: "text-white",
};

const SIZE_CONTAINER: Record<Size, string> = {
  sm: "px-3.5 py-2 rounded-lg",
  md: "px-4 py-3 rounded-xl",
  lg: "px-6 py-4 rounded-xl",
};

const SIZE_LABEL: Record<Size, string> = {
  sm: "text-sm font-semibold",
  md: "text-[15px] font-semibold",
  lg: "text-base font-semibold",
};

/** Primary action button with variants and loading state. */
export function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  fullWidth = false,
  icon,
  disabled,
  className,
  ...props
}: ButtonProps) {
  const { colors } = useAppTheme();
  const isDisabled = disabled || loading;

  const spinnerColor =
    variant === "primary"
      ? colors.primaryForeground
      : variant === "secondary"
        ? colors.secondaryForeground
        : variant === "danger"
          ? "#FFFFFF"
          : colors.primary;

  return (
    <Pressable
      disabled={isDisabled}
      className={`flex-row items-center justify-center gap-2 ${SIZE_CONTAINER[size]} ${
        CONTAINER[variant]
      } ${isDisabled ? "opacity-50" : ""} ${fullWidth ? "w-full" : ""} ${
        className || ""
      }`}
      {...props}
    >
      {loading ? (
        <ActivityIndicator size="small" color={spinnerColor} />
      ) : (
        icon
      )}
      <Text className={`${LABEL[variant]} ${SIZE_LABEL[size]}`}>{children}</Text>
    </Pressable>
  );
}
