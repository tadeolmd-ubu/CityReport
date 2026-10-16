import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { ClipboardList } from "lucide-react-native";
import { FlatList, Text, useWindowDimensions } from "react-native";

import { api } from "@/api/client";
import type { Report } from "@/core/types";
import { mockReports } from "@/core/mocks";
import { EmptyState } from "@/components/EmptyState";
import { ReportCard } from "@/components/ReportCard";
import { ReportStats } from "@/components/ReportStats";
import { Screen } from "@/components/ui/Screen";

/** Assigned reports (WORKER). Endpoint: GET /reports/assigned */
export default function WorkerHome() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const columns = width >= 1280 ? 3 : width >= 768 ? 2 : 1;
  const { data, isLoading, error } = useQuery({
    queryKey: ["reports", "assigned"],
    queryFn: () => api<Report[]>("/reports/assigned"),
    retry: 0,
  });

  const reports =
    data ?? (!isLoading ? mockReports.filter((r) => r.status === "ASSIGNED") : []);

  return (
    <Screen title="Reportes asignados" subtitle="Trabajador">
      <ReportStats reports={reports} />

      {error ? (
        <Text className="text-warning text-xs">
          Sin conexión con el backend — mostrando datos de ejemplo.
        </Text>
      ) : null}

      <FlatList
        key={columns}
        data={reports}
        numColumns={columns}
        columnWrapperClassName={columns > 1 ? "gap-3" : undefined}
        keyExtractor={(item) => item.id}
        contentContainerClassName="gap-3 pb-8"
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          isLoading ? null : (
            <EmptyState
              icon={ClipboardList}
              title="Nada asignado"
              description="Los reportes asignados a ti aparecerán aquí."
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
