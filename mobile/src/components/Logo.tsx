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
 * Brand logo. Uses the light-colored artwork on dark mode and the
 * dark-colored artwork on light mode (system or manual toggle).
 */
export function Logo({
  size = 44,
  showWordmark = false,
  className,
  testID,
  style,
}: LogoProps) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  // logo-dark.png  = logo de color OSCURO -> va en fondo claro
  // logo-light.png = logo de color CLARO  → va en fondo oscuro
  const source = isDark
    ? require("../../assets/logo/logo-light.png")
    : require("../../assets/logo/logo-dark.png");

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
