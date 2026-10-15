import { Link, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { FolderSearch, UserPlus } from "lucide-react-native";
import { useState } from "react";
import { FlatList, Pressable, Text } from "react-native";

import { api } from "@/api/client";
import type { Report, ReportStatus } from "@/core/types";
import { mockReports } from "@/core/mocks";
import { AppHeader } from "@/components/AppHeader";
import { EmptyState } from "@/components/EmptyState";
import { ReportCard } from "@/components/ReportCard";
import { SegmentedControl } from "@/components/SegmentedControl";
import { Screen } from "@/components/ui/Screen";
import { useAppTheme } from "@/theme/useAppTheme";

const FILTERS = ["ALL", "PENDING", "ASSIGNED", "RESOLVED"] as const;

/** Government panel. Endpoint: GET /reports?status= */
export default function GovPanel() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const [filter, setFilter] = useState<ReportStatus | "ALL">("ALL");

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["reports", { status: filter }],
    queryFn: () =>
      api<Report[]>(filter === "ALL" ? "/reports" : `/reports?status=${filter}`),
    retry: 0,
  });

  const reports = data ?? (!isLoading ? mockReports : []);
  const filtered = reports.filter((r) => filter === "ALL" || r.status === filter);

  return (
    <Screen>
      <AppHeader
        title="Panel de reportes"
        subtitle="Gobierno"
        action={
          <Link href="/gov/new-worker" asChild>
            <Pressable
              accessibilityLabel="Nuevo trabajador"
              className="flex-row items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-2"
            >
              <UserPlus size={16} color={colors.primary} />
              <Text className="text-primary text-xs font-semibold">
                Trabajador
              </Text>
            </Pressable>
          </Link>
        }
      />

      <SegmentedControl options={FILTERS} value={filter} onChange={setFilter} />

      {error ? (
        <Text onPress={() => refetch()} className="text-warning text-xs">
          Backend offline — showing demo data. Tap to retry.
        </Text>
      ) : null}

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerClassName="gap-3 pb-8"
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          isLoading ? null : (
            <EmptyState
              icon={FolderSearch}
              title="Sin reportes"
              description="No hay reportes para este filtro."
            />
          )
        }
        renderItem={({ item }) => (
          <ReportCard
            report={item}
            onPress={() =>
              router.push({ pathname: "/gov/[id]", params: { id: item.id } })
            }
          />
        )}
      />
    </Screen>
  );
}
