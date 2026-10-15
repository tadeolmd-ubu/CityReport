import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { Check, MapPin } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { api } from "@/api/client";
import type { Report, User } from "@/core/types";
import { findMockReport } from "@/core/mocks";
import { listDemoWorkers } from "@/core/demoWorkers";
import { AppHeader } from "@/components/AppHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { StatusBadge } from "@/components/StatusBadge";
import { useAppTheme } from "@/theme/useAppTheme";

/**
 * Detail + assign (GOVERNMENT). Endpoint: PATCH /reports/:id/assign.
 * PENDING -> ASSIGNED requires a WORKER id (PLAN.md F4).
 */
export default function GovReportDetail() {
  const { colors } = useAppTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [workerId, setWorkerId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const report = findMockReport(id);
  const workers: User[] = listDemoWorkers();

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
      setError(err instanceof Error ? err.message : "Could not assign the report");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen scroll>
      <AppHeader title="Detalle del reporte" subtitle="Gobierno" backHref="/gov" />

      {report ? (
        <Card className="gap-3">
          <Image
            source={{ uri: report.photoUrl }}
            className="h-44 w-full rounded-xl bg-surface-muted"
            contentFit="cover"
            transition={150}
          />
          <View className="flex-row items-center justify-between">
            <StatusBadge status={report.status} />
            <Text className="text-text-muted text-[11px]">
              {new Date(report.createdAt).toLocaleDateString()}
            </Text>
          </View>
          <Text className="text-text text-[15px] leading-6">
            {report.description}
          </Text>
          {report.latitude != null && report.longitude != null ? (
            <View className="flex-row items-center gap-1">
              <MapPin size={12} color={colors.textMuted} />
              <Text className="text-text-muted text-xs">
                {report.latitude.toFixed(4)}, {report.longitude.toFixed(4)}
              </Text>
            </View>
          ) : null}
        </Card>
      ) : (
        <Card>
          <Text className="text-text-muted">Report not found.</Text>
        </Card>
      )}

      <View className="gap-1">
        <Text className="text-text text-base font-semibold">
          Assign to a worker
        </Text>
        <Text className="text-text-muted text-xs">
          Pick who will handle this report.
        </Text>
      </View>

      <View className="gap-2">
        {workers.map((worker) => {
          const active = workerId === worker.id;
          return (
            <Pressable
              key={worker.id}
              onPress={() => setWorkerId(worker.id)}
              className={`flex-row items-center gap-3 rounded-xl border px-4 py-3 ${
                active ? "border-primary bg-primary/10" : "border-border bg-surface"
              }`}
            >
              <View
                className={`h-9 w-9 items-center justify-center rounded-full ${
                  active ? "bg-primary" : "bg-surface-muted"
                }`}
              >
                <Text
                  className={`font-bold ${
                    active ? "text-primary-foreground" : "text-text-muted"
                  }`}
                >
                  {worker.fullName.charAt(0)}
                </Text>
              </View>
              <View className="flex-1">
                <Text className="text-text font-medium">{worker.fullName}</Text>
                <Text className="text-text-muted text-xs">{worker.email}</Text>
              </View>
              {active ? <Check size={18} color={colors.primary} /> : null}
            </Pressable>
          );
        })}
      </View>

      <Input
        label="Or paste a worker ID"
        placeholder="worker UUID"
        autoCapitalize="none"
        value={workerId}
        onChangeText={setWorkerId}
      />

      {error ? <Text className="text-danger text-sm">{error}</Text> : null}

      <Button
        variant="primary"
        size="lg"
        fullWidth
        disabled={!workerId}
        loading={loading}
        onPress={onAssign}
      >
        {loading ? "Assigning…" : "Assign report"}
      </Button>
    </Screen>
  );
}
