import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { router } from "expo-router";
import { useState } from "react";
import { Button, Image, StyleSheet, Text, TextInput } from "react-native";

import { api } from "@/api/client";
import type { Report } from "@/core/types";
import { Screen } from "@/ui/screen";

/**
 * Crear reporte (CITIZEN). Endpoint: POST /reports (multipart/form-data).
 * La foto viaja por la API, que la sube a Supabase Storage (ARQUITECTURA §10).
 */
export default function NewReport() {
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function pickPhoto() {
    const result = await ImagePicker.launchCameraAsync({ quality: 0.7 });
    if (!result.canceled) setPhoto(result.assets[0]);
  }

  async function onSubmit() {
    if (!photo) {
      setError("Adjunta una foto");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const location = await Location.getCurrentPositionAsync();
      const form = new FormData();
      form.append("description", description);
      form.append("latitude", String(location.coords.latitude));
      form.append("longitude", String(location.coords.longitude));
      form.append("photo", {
        uri: photo.uri,
        name: "photo.jpg",
        type: "image/jpeg",
      } as unknown as Blob);

      await api<Report>("/reports", { method: "POST", body: form });
      router.replace("/citizen");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear el reporte");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen title="Nuevo reporte">
      <TextInput
        style={styles.input}
        placeholder="Describe el bache"
        multiline
        value={description}
        onChangeText={setDescription}
      />
      {photo ? <Image source={{ uri: photo.uri }} style={styles.preview} /> : null}
      <Button title={photo ? "Cambiar foto" : "Tomar foto"} onPress={pickPhoto} />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button title={loading ? "Enviando…" : "Enviar"} onPress={onSubmit} disabled={loading} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: { borderWidth: 1, borderColor: "#ccc", borderRadius: 8, padding: 12, minHeight: 80 },
  preview: { width: "100%", height: 200, borderRadius: 8 },
  error: { color: "#c00" },
});
