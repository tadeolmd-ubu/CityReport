import { Link, usePathname } from "expo-router";
import type { Href } from "expo-router";
import {
  ClipboardList,
  FileText,
  LayoutDashboard,
  Plus,
  UserPlus,
  X,
} from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { Logo } from "@/components/Logo";
import { LogoutButton } from "@/components/LogoutButton";
import { useAppTheme } from "@/theme/useAppTheme";

type NavItem = { href: Href; label: string; icon: LucideIcon };

/**
 * Role-based navigation. Links point at existing routes only; the current
 * path selects the group and the active item.
 */
const NAV_GROUPS: { match: string; label: string; items: NavItem[] }[] = [
  {
    match: "/citizen",
    label: "Ciudadano",
    items: [
      { href: "/citizen", label: "Mis reportes", icon: FileText },
      { href: "/citizen/new", label: "Nuevo reporte", icon: Plus },
    ],
  },
  {
    match: "/worker",
    label: "Trabajador",
    items: [
      { href: "/worker", label: "Reportes asignados", icon: ClipboardList },
    ],
  },
  {
    match: "/gov",
    label: "Gobierno",
    items: [
      { href: "/gov", label: "Panel de reportes", icon: LayoutDashboard },
      { href: "/gov/new-worker", label: "Nuevo trabajador", icon: UserPlus },
    ],
  },
];

type AppSidebarProps = {
  open: boolean;
  onClose: () => void;
};

/** Desktop-only lateral menu opened by the burger button in `AppNavbar`. */
export function AppSidebar({ open, onClose }: AppSidebarProps) {
  const pathname = usePathname();
  const { colors } = useAppTheme();

  if (!open) return null;

  const group = NAV_GROUPS.find((g) => pathname.startsWith(g.match)) ?? NAV_GROUPS[0];
  const root = group.items[0].href as string;

  return (
    <View className="absolute inset-0 z-50 hidden md:block">
      <Pressable
        accessibilityLabel="Cerrar menú"
        className="absolute inset-0 bg-black/40"
        onPress={onClose}
      />

      <View className="absolute left-0 top-0 h-full w-72 gap-5 border-r border-border bg-surface p-5">
        <View className="flex-row items-center justify-between">
          <Logo size={36} showWordmark />
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Cerrar menú"
            className="h-9 w-9 items-center justify-center rounded-full border border-border"
          >
            <X size={16} color={colors.textMuted} />
          </Pressable>
        </View>

        <View className="gap-1.5">
          <Text className="px-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-text-muted">
            {group.label}
          </Text>

          {group.items.map((item) => {
            const href = item.href as string;
            const isRoot = href === root;
            const active =
              pathname === href ||
              (isRoot &&
                pathname.startsWith(`${root}/`) &&
                !group.items.some(
                  (i) => i.href !== root && pathname.startsWith(i.href as string),
                ));

            const Icon = item.icon;
            return (
              <Link key={href} href={item.href} asChild>
                <Pressable
                  onPress={onClose}
                  className={`flex-row items-center gap-3 rounded-xl px-3 py-2.5 ${
                    active ? "bg-primary" : "bg-transparent"
                  }`}
                >
                  <Icon
                    size={18}
                    color={active ? colors.primaryForeground : colors.textMuted}
                  />
                  <Text
                    className={`text-sm font-semibold ${
                      active ? "text-primary-foreground" : "text-text"
                    }`}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              </Link>
            );
          })}
        </View>

        <View className="mt-auto">
          <LogoutButton variant="row" />
        </View>
      </View>
    </View>
  );
}
