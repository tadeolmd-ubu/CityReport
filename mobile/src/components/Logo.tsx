import { Image } from "expo-image";
import { Text, View } from "react-native";
import { useColorScheme } from "nativewind";

type LogoProps = {
  /** Square size of the mark in px. */
  size?: number;
  /** Render the "CityReport" wordmark next to the mark. */
  showWordmark?: boolean;
  className?: string;
  testID?: string;
  style?: any;
};

/**
 * Brand logo. Swaps between the light and dark artwork based on the active
 * color scheme (system or manual toggle).
 */
export function Logo({
  size = 44,
  showWordmark = false,
  className,
  testID,
  style,
}: LogoProps) {
  const { colorScheme } = useColorScheme();
  const source =
    colorScheme === "dark"
      ? require("../../assets/logo/logo-dark.png")
      : require("../../assets/logo/logo-light.png");

  return (
    <View className={`flex-row items-center gap-3 ${className || ""}`}>
      <Image
        source={source}
        style={[{ width: size, height: size }, style]}
        contentFit="contain"
        transition={150}
        testID={testID}
      />
      {showWordmark ? (
        <Text className="text-text text-lg font-bold tracking-tight">
          CityReport
        </Text>
      ) : null}
    </View>
  );
}
