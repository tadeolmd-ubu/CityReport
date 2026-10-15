import { Link } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { FileText, Plus } from "lucide-react-native";
import { FlatList, Text } from "react-native";

import { api } from "@/api/client";
import type { Report } from "@/core/types";
import { mockReports } from "@/core/mocks";
import { AppHeader } from "@/components/AppHeader";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/EmptyState";
import { ReportCard } from "@/components/ReportCard";
import { Screen } from "@/components/ui/Screen";
import { useAppTheme } from "@/theme/useAppTheme";

/** My reports (CITIZEN). Endpoint: GET /reports/mine */
export default function CitizenHome() {
  const { colors } = useAppTheme();
  const { data, isLoading, error } = useQuery({
    queryKey: ["reports", "mine"],
    queryFn: () => api<Report[]>("/reports/mine"),
    retry: 0,
  });

  const reports = data ?? (!isLoading ? mockReports.slice(0, 2) : []);

  return (
    <Screen>
      <AppHeader title="Mis reportes" subtitle="Ciudadano" />

      <Link href="/citizen/new" asChild>
        <Button
          variant="primary"
          size="md"
          fullWidth
          icon={<Plus size={18} color={colors.primaryForeground} />}
        >
          Reportar incidencia
        </Button>
      </Link>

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
