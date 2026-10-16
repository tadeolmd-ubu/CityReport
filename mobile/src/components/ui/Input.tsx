import { useState } from "react";
import type { ReactNode } from "react";
import { Text, TextInput, View } from "react-native";
import type { TextInputProps } from "react-native";

import { useAppTheme } from "@/theme/useAppTheme";

type InputProps = TextInputProps & {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  className?: string;
};

/** Themed text input with optional label, hint, error and leading/trailing icons. */
export function Input({
  label,
  hint,
  error,
  leftIcon,
  rightIcon,
  className,
  onFocus,
  onBlur,
  ...props
}: InputProps) {
  const { colors } = useAppTheme();
  const [focused, setFocused] = useState(false);

  const border = error
    ? "border-danger"
    : focused
      ? "border-primary"
      : "border-border";

  return (
    <View className={`gap-1.5 ${className || ""}`}>
      {label ? (
        <Text className="text-text-muted text-sm font-medium">{label}</Text>
      ) : null}

      <View
        className={`flex-row items-center gap-2 rounded-xl border bg-surface px-3.5 ${border}`}
      >
        {leftIcon}
        <TextInput
          className="flex-1 py-3 text-[15px] text-text"
          placeholderTextColor={colors.textMuted}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...props}
        />
        {rightIcon}
      </View>

      {error ? (
        <Text className="text-danger text-xs">{error}</Text>
      ) : hint ? (
        <Text className="text-text-muted text-xs">{hint}</Text>
      ) : null}
    </View>
  );
}
