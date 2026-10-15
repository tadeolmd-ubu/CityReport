import type { ReportStatus } from "@/core/types";
import { Badge } from "@/components/ui/Badge";

const TONES: Record<ReportStatus, "secondary" | "primary" | "success"> = {
  PENDING: "secondary",
  ASSIGNED: "primary",
  RESOLVED: "success",
};

const LABELS: Record<ReportStatus, string> = {
  PENDING: "PENDING",
  ASSIGNED: "ASSIGNED",
  RESOLVED: "RESOLVED",
};

/** Report status pill with consistent tone mapping. */
export function StatusBadge({ status }: { status: ReportStatus }) {
  return <Badge label={LABELS[status]} tone={TONES[status]} />;
}
