import type { PropsWithChildren } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type ScreenProps = PropsWithChildren<{
  title?: string;
  subtitle?: string;
  /** Wrap the content in a ScrollView (default: false, use FlatList screens). */
  scroll?: boolean;
  /** Extra classes for the content container. */
  contentClassName?: string;
}>;

/** Themed screen shell with safe areas and consistent padding. */
export function Screen({
  title,
  subtitle,
  scroll = false,
  contentClassName,
  children,
}: ScreenProps) {
  const body = (
    <View className={`flex-1 gap-4 ${contentClassName || ""}`}>
      {title ? (
        <View className="gap-0.5">
          <Text className="text-2xl font-bold tracking-tight text-text">
            {title}
          </Text>
          {subtitle ? (
            <Text className="text-sm text-text-muted">{subtitle}</Text>
          ) : null}
        </View>
      ) : null}
      {children}
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top", "bottom"]}>
      {scroll ? (
        <ScrollView
          className="flex-1 px-5 pt-4"
          contentContainerClassName="pb-8"
          keyboardShouldPersistTaps="handled"
        >
          {body}
        </ScrollView>
      ) : (
        <View className="flex-1 px-5 pt-4">{body}</View>
      )}
    </SafeAreaView>
  );
}
