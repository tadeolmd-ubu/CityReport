import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { Camera, ImageIcon } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { api } from "@/api/client";
import type { Report } from "@/core/types";
import { findMockReport } from "@/core/mocks";
import { simulatedPhotoUrl } from "@/core/photos";
import { AppHeader } from "@/components/AppHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { StatusBadge } from "@/components/StatusBadge";
import { useAppTheme } from "@/theme/useAppTheme";

/**
 * Detail + evidence upload (WORKER). Endpoint: POST /reports/:id/resolve (JSON).
 * ASSIGNED -> RESOLVED requires evidencePhotoUrl (PLAN.md F5).
 */
export default function WorkerReportDetail() {
  const { colors } = useAppTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [notes, setNotes] = useState("");
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const report = findMockReport(id);

  async function pickPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.7 });
    if (!result.canceled) setPhoto(result.assets[0]);
  }

  async function onResolve() {
    if (!photo) {
      setError("Evidence photo is required");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await api<Report>(`/reports/${id}/resolve`, {
        method: "POST",
        body: JSON.stringify({
          evidencePhotoUrl: simulatedPhotoUrl(),
          resolutionNotes: notes,
        }),
      });
      router.replace("/worker");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resolve the report");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen scroll>
      <AppHeader title="Resolve report" subtitle="Worker" backHref="/worker" />

      {report ? (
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
        </Card>
      ) : null}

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
            <Text className="text-text font-semibold">Add evidence</Text>
            <Text className="text-text-muted text-xs">
              Photo proof of the resolved issue
            </Text>
          </Card>
        )}
      </Pressable>

      <Input
        label="Resolution notes"
        placeholder="What did you do to fix it?"
        multiline
        numberOfLines={4}
        className="min-h-24"
        value={notes}
        onChangeText={setNotes}
      />

      <View className="gap-2">
        <Button
          variant="outline"
          fullWidth
          onPress={pickPhoto}
          icon={<ImageIcon size={18} color={colors.text} />}
        >
          {photo ? "Change evidence" : "Add evidence"}
        </Button>

        <Button
          variant="primary"
          size="lg"
          fullWidth
          loading={loading}
          onPress={onResolve}
        >
          {loading ? "Sending…" : "Mark as resolved"}
        </Button>
      </View>

      {error ? <Text className="text-danger text-sm">{error}</Text> : null}
    </Screen>
  );
}
