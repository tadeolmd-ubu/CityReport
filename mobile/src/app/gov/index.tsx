import { Link } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";

import { api } from "@/api/client";
import type { Report, ReportStatus } from "@/core/types";
import { Screen } from "@/ui/screen";

const FILTERS: (ReportStatus | "ALL")[] = ["ALL", "PENDING", "ASSIGNED", "RESOLVED"];

/** Panel de gobierno (GOVERNMENT). Endpoint: GET /reports?status= */
export default function GovPanel() {
  const [filter, setFilter] = useState<ReportStatus | "ALL">("ALL");

  const { data, isLoading, error } = useQuery({
    queryKey: ["reports", { status: filter }],
    queryFn: () =>
      api<Report[]>(filter === "ALL" ? "/reports" : `/reports?status=${filter}`),
  });

  return (
    <Screen title="Panel de reportes">
      <View style={styles.filters}>
        {FILTERS.map((option) => (
          <Pressable
            key={option}
            onPress={() => setFilter(option)}
            style={[styles.chip, filter === option && styles.chipActive]}
          >
            <Text>{option}</Text>
          </Pressable>
        ))}
      </View>

      {isLoading ? <Text>Cargando…</Text> : null}
      {error ? <Text style={styles.error}>{error.message}</Text> : null}

      <FlatList
        data={data ?? []}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Link href={{ pathname: "/gov/[id]", params: { id: item.id } }} asChild>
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
  filters: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  chip: { borderWidth: 1, borderColor: "#ccc", borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12 },
  chipActive: { backgroundColor: "#e0e0e0" },
  card: { borderWidth: 1, borderColor: "#ddd", borderRadius: 8, padding: 12, gap: 4 },
  status: { fontWeight: "700", fontSize: 12 },
  error: { color: "#c00" },
});
