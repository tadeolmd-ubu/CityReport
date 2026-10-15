import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { ClipboardList } from "lucide-react-native";
import { FlatList, Text } from "react-native";

import { api } from "@/api/client";
import type { Report } from "@/core/types";
import { mockReports } from "@/core/mocks";
import { AppHeader } from "@/components/AppHeader";
import { EmptyState } from "@/components/EmptyState";
import { ReportCard } from "@/components/ReportCard";
import { Screen } from "@/components/ui/Screen";

/** Assigned reports (WORKER). Endpoint: GET /reports/assigned */
export default function WorkerHome() {
  const router = useRouter();
  const { data, isLoading, error } = useQuery({
    queryKey: ["reports", "assigned"],
    queryFn: () => api<Report[]>("/reports/assigned"),
    retry: 0,
  });

  const reports =
    data ?? (!isLoading ? mockReports.filter((r) => r.status === "ASSIGNED") : []);

  return (
    <Screen>
      <AppHeader title="Assigned reports" subtitle="Worker" />

      {error ? (
        <Text className="text-warning text-xs">
          Backend offline — showing demo data.
        </Text>
      ) : null}

      <FlatList
        data={reports}
        keyExtractor={(item) => item.id}
        contentContainerClassName="gap-3 pb-8"
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          isLoading ? null : (
            <EmptyState
              icon={ClipboardList}
              title="Nothing assigned"
              description="Reports assigned to you will show up here."
            />
          )
        }
        renderItem={({ item }) => (
          <ReportCard
            report={item}
            onPress={() =>
              router.push({ pathname: "/worker/[id]", params: { id: item.id } })
            }
          />
        )}
      />
    </Screen>
  );
}
