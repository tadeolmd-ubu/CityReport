import { Pressable, ScrollView, Text, View } from "react-native";

type SegmentedControlProps<T extends string> = {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  /** Optional display labels, keyed by option value. Falls back to the value. */
  labels?: Record<string, string>;
};

/** Horizontal segmented control used for report filters. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  labels,
}: SegmentedControlProps<T>) {
  return (
    <View className="self-start rounded-full border border-border bg-surface-muted p-1">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-1 pr-1"
      >
        {options.map((option) => {
          const active = option === value;
          return (
            <Pressable
              key={option}
              onPress={() => onChange(option)}
              className={`rounded-full px-4 py-2 ${
                active ? "bg-primary" : "bg-transparent"
              }`}
            >
              <Text
                className={`text-[13px] font-semibold ${
                  active ? "text-primary-foreground" : "text-text-muted"
                }`}
              >
                {labels?.[option] ?? option}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
