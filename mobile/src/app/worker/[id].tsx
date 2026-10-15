import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Button, Image, StyleSheet, Text, TextInput } from "react-native";

import { api } from "@/api/client";
import type { Report } from "@/core/types";
import { Screen } from "@/ui/screen";

/**
 * Detalle + subir evidencia (WORKER). Endpoint: POST /reports/:id/resolve.
 * ASSIGNED -> RESOLVED exige evidencePhotoUrl (ARQUITECTURA §7.7).
 */
export default function WorkerReportDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [notes, setNotes] = useState("");
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function pickPhoto() {
    const result = await ImagePicker.launchCameraAsync({ quality: 0.7 });
    if (!result.canceled) setPhoto(result.assets[0]);
  }

  async function onResolve() {
    if (!photo) {
      setError("La evidencia fotográfica es obligatoria");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("resolutionNotes", notes);
      form.append("evidence", {
        uri: photo.uri,
        name: "evidence.jpg",
        type: "image/jpeg",
      } as unknown as Blob);

      await api<Report>(`/reports/${id}/resolve`, { method: "POST", body: form });
      router.replace("/worker");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al resolver");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen title={`Reporte ${id}`}>
      <TextInput
        style={styles.input}
        placeholder="Notas de resolución"
        multiline
        value={notes}
        onChangeText={setNotes}
      />
      {photo ? <Image source={{ uri: photo.uri }} style={styles.preview} /> : null}
      <Button title={photo ? "Cambiar evidencia" : "Subir evidencia"} onPress={pickPhoto} />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button title={loading ? "Enviando…" : "Marcar como resuelto"} onPress={onResolve} disabled={loading} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: { borderWidth: 1, borderColor: "#ccc", borderRadius: 8, padding: 12, minHeight: 80 },
  preview: { width: "100%", height: 200, borderRadius: 8 },
  error: { color: "#c00" },
});
