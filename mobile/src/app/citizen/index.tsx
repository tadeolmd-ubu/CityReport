import { Link } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { FileText, Plus } from "lucide-react-native";
import { FlatList, Text, useWindowDimensions } from "react-native";

import { api } from "@/api/client";
import type { Report } from "@/core/types";
import { mockReports } from "@/core/mocks";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/EmptyState";
import { ReportCard } from "@/components/ReportCard";
import { ReportStats } from "@/components/ReportStats";
import { Screen } from "@/components/ui/Screen";
import { useAppTheme } from "@/theme/useAppTheme";

/** My reports (CITIZEN). Endpoint: GET /reports/mine */
export default function CitizenHome() {
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();
  const columns = width >= 1280 ? 3 : width >= 768 ? 2 : 1;
  const { data, isLoading, error } = useQuery({
    queryKey: ["reports", "mine"],
    queryFn: () => api<Report[]>("/reports/mine"),
    retry: 0,
  });

  const reports = data ?? (!isLoading ? mockReports.slice(0, 2) : []);

  return (
    <Screen title="Mis reportes" subtitle="Ciudadano">
      <ReportStats reports={reports} />

      <Link href="/citizen/new" asChild>
        <Button
          variant="primary"
          size="md"
          fullWidth
          className="md:w-64"
          icon={<Plus size={18} color={colors.primaryForeground} />}
        >
          Reportar incidencia
        </Button>
      </Link>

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
              icon={FileText}
              title="Aún no hay reportes"
              description="Tus reportes aparecerán aquí."
            />
          )
        }
        renderItem={({ item }) => <ReportCard report={item} />}
      />
    </Screen>
  );
}
