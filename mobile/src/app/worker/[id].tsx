import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, ImageIcon } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { getReport, resolveReport, uploadPhoto } from "@/api/endpoints";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { StatusBadge } from "@/components/StatusBadge";
import { useAppTheme } from "@/theme/useAppTheme";

/**
 * Detail + evidence upload (WORKER). Endpoints: GET /reports/:id y
 * POST /reports/:id/resolve. ASSIGNED -> RESOLVED requiere evidencePhotoUrl (PLAN.md F5).
 */
export default function WorkerReportDetail() {
  const { colors } = useAppTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState("");
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data: report, isLoading } = useQuery({
    queryKey: ["report", id],
    queryFn: () => getReport(id),
    retry: 0,
  });

  const resolve = useMutation({
    mutationFn: async () => {
      if (!photo) throw new Error("Se requiere una foto como evidencia");
      const uploaded = await uploadPhoto(photo);
      const resolutionNotes = notes.trim();
      return resolveReport(id, {
        evidencePhotoUrl: uploaded.url,
        // La API exige ≥1 carácter si se envía: la omitimos cuando está vacío.
        ...(resolutionNotes ? { resolutionNotes } : {}),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reports"] });
      router.replace("/worker");
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : "No se pudo resolver el reporte");
    },
  });

  async function pickPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.7 });
    if (!result.canceled) setPhoto(result.assets[0]);
  }

  function onResolve() {
    if (!photo) {
      setError("Se requiere una foto como evidencia");
      return;
    }
    setError(null);
    resolve.mutate();
  }

  const canResolve = report?.status === "ASSIGNED";

  return (
    <Screen scroll title="Resolver reporte" subtitle="Trabajador" backHref="/worker">
      {isLoading ? (
        <Card>
          <Text className="text-text-muted">Cargando reporte…</Text>
        </Card>
      ) : report ? (
        <Card className="gap-3">
          <View className="flex-row items-center justify-between">
            <StatusBadge status={report.status} />
            <Text className="text-text-muted text-[11px]">
              {new Date(report.createdAt).toLocaleDateString()}
            </Text>
          </View>
          <Text className="text-text text-[15px] leading-6">
            {report.description}
          </Text>
          {report.categoria || report.area ? (
            <Text className="text-text-muted text-xs">
              {[report.area?.nombre, report.categoria?.nombre]
                .filter(Boolean)
                .join(" · ")}
            </Text>
          ) : null}
        </Card>
      ) : null}

      {report && !canResolve ? (
        <Card>
          <Text className="text-text-muted text-sm">
            Este reporte no está asignado, por lo que no se puede resolver.
          </Text>
        </Card>
      ) : null}

      {canResolve ? (
        <>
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
                <Text className="text-text font-semibold">Agregar evidencia</Text>
                <Text className="text-text-muted text-xs">
                  Foto como comprobante del problema resuelto
                </Text>
              </Card>
            )}
          </Pressable>

          <Input
            label="Notas de resolución"
            placeholder="¿Qué hiciste para resolverlo?"
            multiline
            numberOfLines={4}
            className="min-h-24"
            value={notes}
            onChangeText={setNotes}
            hint="Opcional."
          />

          <View className="gap-2">
            <Button
              variant="outline"
              fullWidth
              onPress={pickPhoto}
              icon={<ImageIcon size={18} color={colors.text} />}
            >
              {photo ? "Cambiar evidencia" : "Agregar evidencia"}
            </Button>

            <Button
              variant="primary"
              size="lg"
              fullWidth
              loading={resolve.isPending}
              onPress={onResolve}
            >
              {resolve.isPending ? "Enviando…" : "Marcar como resuelto"}
            </Button>
          </View>
        </>
      ) : null}

      {error ? <Text className="text-danger text-sm">{error}</Text> : null}
    </Screen>
  );
}
