import { Pressable, ScrollView, Text } from "react-native";

type SegmentedControlProps<T extends string> = {
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
};

/** Horizontal segmented control used for report filters. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerClassName="gap-2 pr-2"
    >
      {options.map((option) => {
        const active = option === value;
        return (
          <Pressable
            key={option}
            onPress={() => onChange(option)}
            className={`rounded-full border px-4 py-2 ${
              active
                ? "border-primary bg-primary"
                : "border-border bg-surface"
            }`}
          >
            <Text
              className={`text-[13px] font-semibold ${
                active ? "text-primary-foreground" : "text-text-muted"
              }`}
            >
              {option}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
