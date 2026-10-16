import { useState } from "react";
import type { PropsWithChildren, ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppHeader } from "@/components/AppHeader";
import { AppNavbar } from "@/components/AppNavbar";
import { AppSidebar } from "@/components/AppSidebar";

type ScreenProps = PropsWithChildren<{
  title?: string;
  subtitle?: string;
  backHref?: string;
  action?: ReactNode;
  /** Wrap the content in a ScrollView (default: false, use FlatList screens). */
  scroll?: boolean;
  /** Extra classes for the content container. */
  contentClassName?: string;
}>;

/**
 * Themed screen shell with safe areas and consistent padding.
 *
 * On small screens it renders the mobile `AppHeader` inside the content, just
 * like before. On `md:` and up it switches to a desktop dashboard chrome: a
 * wine top navbar plus an optional lateral (burger) menu, with the content
 * centered and constrained to a comfortable reading width.
 */
export function Screen({
  title,
  subtitle,
  backHref,
  action,
  scroll = false,
  contentClassName,
  children,
}: ScreenProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const body = (
    <View className={`flex-1 gap-4 ${contentClassName || ""}`}>{children}</View>
  );

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top", "bottom"]}>
      <AppNavbar
        title={title}
        subtitle={subtitle}
        backHref={backHref}
        action={action}
        onMenuToggle={() => setMenuOpen((open) => !open)}
      />
      <AppSidebar open={menuOpen} onClose={() => setMenuOpen(false)} />

      <View className="flex-1 items-center">
        <View className="w-full max-w-[1200px] flex-1 px-5 pt-4 md:px-8 md:py-8">
          <View className="md:hidden">
            <AppHeader
              title={title ?? ""}
              subtitle={subtitle}
              backHref={backHref}
              action={action}
            />
          </View>

          {scroll ? (
            <ScrollView
              className="flex-1"
              contentContainerClassName="pb-8"
              keyboardShouldPersistTaps="handled"
            >
              {body}
            </ScrollView>
          ) : (
            <View className="flex-1">{body}</View>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}
