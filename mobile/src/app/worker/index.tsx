import { Link } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";

import { api } from "@/api/client";
import type { Report } from "@/core/types";
import { Screen } from "@/ui/screen";

/** Reportes asignados (WORKER). Endpoint: GET /reports/assigned */
export default function WorkerHome() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["reports", "assigned"],
    queryFn: () => api<Report[]>("/reports/assigned"),
  });

  return (
    <Screen title="Reportes asignados">
      {isLoading ? <Text>Cargando…</Text> : null}
      {error ? <Text style={styles.error}>{error.message}</Text> : null}

      <FlatList
        data={data ?? []}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Link href={{ pathname: "/worker/[id]", params: { id: item.id } }} asChild>
            <Pressable style={styles.card}>
              <Text style={styles.status}>{item.status}</Text>
              <Text>{item.description}</Text>
            </Pressable>
          </Link>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderColor: "#ddd", borderRadius: 8, padding: 12, gap: 4 },
  status: { fontWeight: "700", fontSize: 12 },
  error: { color: "#c00" },
});
