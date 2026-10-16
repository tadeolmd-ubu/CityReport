import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Camera, ImageIcon } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { createReport, listCategories, uploadPhoto } from "@/api/endpoints";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { useAppTheme } from "@/theme/useAppTheme";

/**
 * Create report (CITIZEN). Endpoint: POST /reports (JSON, PLAN.md F2).
 * La foto subida se simula con una URL de marcador (plan B); igual se muestra la
 * vista previa local para que el flujo se sienta real.
 */
export default function NewReport() {
  const { colors } = useAppTheme();
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [categoriaId, setCategoriaId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { data: categorias } = useQuery({
    queryKey: ["categories"],
    queryFn: () => listCategories(),
    retry: 0,
  });

  async function pickPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.7 });
    if (!result.canceled) setPhoto(result.assets[0]);
  }

  /**
   * Pide permiso de ubicación y devuelve las coordenadas actuales. Si el usuario
   * lo niega o falla la lectura, devuelve null: la ubicación es opcional, así que
   * el reporte se sube igual sin latitud/longitud.
   */
  async function currentCoords(): Promise<{
    latitude: number;
    longitude: number;
  } | null> {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return null;

      const position =
        (await Location.getLastKnownPositionAsync()) ??
        (await Location.getCurrentPositionAsync({}));
      return {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };
    } catch {
      return null;
    }
  }

  async function onSubmit() {
    if (!photo) {
      setError("Adjunta una foto para continuar");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const uploaded = await uploadPhoto(photo);
      const coords = await currentCoords();
      await createReport({
        description,
        photoUrl: uploaded.url,
        ...(coords ?? {}),
        ...(categoriaId ? { categoriaId } : {}),
      });
      router.replace("/citizen");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear el reporte");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen scroll title="Nuevo reporte" subtitle="Ciudadano" backHref="/citizen">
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
        <Text className="text-text text-sm font-semibold">Categoría (opcional)</Text>
        <View className="flex-row flex-wrap gap-2">
          {(categorias ?? []).map((categoria) => {
            const active = categoriaId === categoria.id;
            return (
              <Pressable
                key={categoria.id}
                onPress={() => setCategoriaId(active ? null : categoria.id)}
                className={`rounded-full border px-3.5 py-2 ${
                  active ? "border-primary bg-primary" : "border-border bg-surface"
                }`}
              >
                <Text
                  className={`text-xs font-medium ${
                    active ? "text-primary-foreground" : "text-text"
                  }`}
                >
                  {categoria.nombre}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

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
