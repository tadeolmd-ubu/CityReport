import { Link } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Button, FlatList, StyleSheet, Text, View } from "react-native";

import { api } from "@/api/client";
import type { Report } from "@/core/types";
import { Screen } from "@/ui/screen";

/** Mis reportes (CITIZEN). Endpoint: GET /reports/mine */
export default function CitizenHome() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["reports", "mine"],
    queryFn: () => api<Report[]>("/reports/mine"),
  });

  return (
    <Screen title="Mis reportes">
      <Link href="/citizen/new" asChild>
        <Button title="Reportar un bache" onPress={() => {}} />
      </Link>

      {isLoading ? <Text>Cargando…</Text> : null}
      {error ? <Text style={styles.error}>{error.message}</Text> : null}

      <FlatList
        data={data ?? []}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.status}>{item.status}</Text>
            <Text>{item.description}</Text>
          </View>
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
