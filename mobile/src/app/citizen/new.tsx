import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { router } from "expo-router";
import { Camera, ImageIcon } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { api } from "@/api/client";
import type { Report } from "@/core/types";
import { simulatedPhotoUrl } from "@/core/photos";
import { AppHeader } from "@/components/AppHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { useAppTheme } from "@/theme/useAppTheme";

/**
 * Create report (CITIZEN). Endpoint: POST /reports (JSON, PLAN.md F2).
 * The uploaded photo is simulated with a placeholder URL; the local preview is
 * still shown so the flow feels real.
 */
export default function NewReport() {
  const { colors } = useAppTheme();
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function pickPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.7 });
    if (!result.canceled) setPhoto(result.assets[0]);
  }

  async function onSubmit() {
    if (!photo) {
      setError("Attach a photo to continue");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const location = await Location.getCurrentPositionAsync();
      await api<Report>("/reports", {
        method: "POST",
        body: JSON.stringify({
          description,
          photoUrl: simulatedPhotoUrl(),
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        }),
      });
      router.replace("/citizen");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the report");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen scroll>
      <AppHeader title="Nuevo reporte" subtitle="Ciudadano" backHref="/citizen" />

      <Pressable onPress={pickPhoto}>
        {photo ? (
          <Image
            source={{ uri: photo.uri }}
            className="h-52 w-full rounded-2xl bg-surface-muted"
            contentFit="cover"
            transition={150}
          />
        ) : (
          <Card className="h-52 items-center justify-center gap-2 border-dashed">
            <View className="h-12 w-12 items-center justify-center rounded-full bg-surface-muted">
              <Camera size={22} color={colors.textMuted} />
            </View>
            <Text className="text-text font-semibold">Agregar foto</Text>
            <Text className="text-text-muted text-xs">
              Toca para abrir la galería
            </Text>
          </Card>
        )}
      </Pressable>

      <Input
        label="Descripción"
        placeholder="Describe la incidencia, ej. bache en calle principal"
        multiline
        numberOfLines={4}
        className="min-h-24"
        value={description}
        onChangeText={setDescription}
        hint="Sé preciso para agilizar la atención."
      />

      <View className="gap-2">
        <Button
          variant="outline"
          fullWidth
          onPress={pickPhoto}
          icon={<ImageIcon size={18} color={colors.text} />}
        >
          {photo ? "Cambiar foto" : "Agregar foto"}
        </Button>

        <Button
          variant="primary"
          size="lg"
          fullWidth
          loading={loading}
          onPress={onSubmit}
        >
          {loading ? "Enviando…" : "Enviar reporte"}
        </Button>
      </View>

      {error ? <Text className="text-danger text-sm">{error}</Text> : null}
    </Screen>
  );
}
