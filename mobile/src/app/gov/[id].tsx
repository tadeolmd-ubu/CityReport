import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Button, StyleSheet, Text, TextInput } from "react-native";

import { api } from "@/api/client";
import type { Report } from "@/core/types";
import { Screen } from "@/ui/screen";

/**
 * Detalle + asignar (GOVERNMENT). Endpoint: PATCH /reports/:id/assign.
 * PENDING -> ASSIGNED exige assignedToId de un WORKER (ARQUITECTURA §7.7).
 */
export default function GovReportDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [workerId, setWorkerId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onAssign() {
    setLoading(true);
    setError(null);
    try {
      await api<Report>(`/reports/${id}/assign`, {
        method: "PATCH",
        body: JSON.stringify({ assignedToId: workerId }),
      });
      router.replace("/gov");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al asignar");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen title={`Reporte ${id}`}>
      <TextInput
        style={styles.input}
        placeholder="ID del trabajador"
        autoCapitalize="none"
        value={workerId}
        onChangeText={setWorkerId}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button title={loading ? "Asignando…" : "Asignar"} onPress={onAssign} disabled={loading} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: { borderWidth: 1, borderColor: "#ccc", borderRadius: 8, padding: 12 },
  error: { color: "#c00" },
});
