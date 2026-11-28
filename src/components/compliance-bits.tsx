import { Badge } from "./ui";

const META: Record<string, { label: string; tone: "gray" | "amber" | "blue" | "violet" | "green" }> = {
  NOT_STARTED: { label: "Not started", tone: "gray" },
  DOCS_PENDING: { label: "Docs pending", tone: "amber" },
  IN_PROGRESS: { label: "In progress", tone: "blue" },
  UNDER_REVIEW: { label: "Under review", tone: "violet" },
  FILED: { label: "Filed", tone: "green" },
};

export function TaskStatusBadge({ status, overdue }: { status: string; overdue?: boolean }) {
  const m = META[status] ?? META.NOT_STARTED;
  return (
    <span className="inline-flex items-center gap-1">
      <Badge tone={m.tone}>{m.label}</Badge>
      {overdue && <Badge tone="red">Overdue</Badge>}
    </span>
  );
}
