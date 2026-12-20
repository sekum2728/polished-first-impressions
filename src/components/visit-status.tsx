import { Check, X } from "lucide-react";

import { cn } from "@/lib/utils";
import type { VisitStatus } from "@/lib/visits";

const badgeTone: Record<VisitStatus, string> = {
  Diterima: "bg-status-received-bg text-status-received",
  Diproses: "bg-status-processing-bg text-status-processing",
  Disetujui: "bg-status-approved-bg text-status-approved",
  Ditolak: "bg-status-rejected-bg text-status-rejected",
};

export function StatusBadge({ status, className }: { status: VisitStatus; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap",
        badgeTone[status],
        className,
      )}
    >
      {status}
    </span>
  );
}

const STEPS = [
  { key: "Diterima", hint: "Pengajuan masuk" },
  { key: "Diproses", hint: "Ditinjau sekolah" },
  { key: "Disetujui", hint: "Silakan hadir" },
] as const;

/** The three-stage tracker a guest sees. A rejected request stops after "Diterima". */
export function StatusSteps({ status }: { status: VisitStatus }) {
  const rejected = status === "Ditolak";
  const reached = rejected ? 0 : STEPS.findIndex((step) => step.key === status);
  const steps = rejected
    ? [STEPS[0], { key: "Ditolak", hint: "Belum dapat diterima" } as const]
    : STEPS;

  return (
    <ol className="grid gap-3 sm:grid-flow-col sm:auto-cols-fr">
      {steps.map((step, index) => {
        const isRejectedStep = step.key === "Ditolak";
        const done = isRejectedStep || index <= reached;
        return (
          <li
            key={step.key}
            aria-current={step.key === status ? "step" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl border px-4 py-3",
              isRejectedStep
                ? "border-transparent bg-status-rejected-bg text-status-rejected"
                : done
                  ? "border-transparent bg-primary text-primary-foreground"
                  : "border-dashed border-border bg-card text-muted-foreground",
            )}
          >
            <span
              className={cn(
                "grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold",
                isRejectedStep
                  ? "bg-status-rejected text-destructive-foreground"
                  : done
                    ? "bg-gold text-gold-foreground"
                    : "border border-border",
              )}
            >
              {isRejectedStep ? <X className="size-4" /> : done ? <Check className="size-4" /> : index + 1}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold">{step.key}</span>
              <span className="block text-xs opacity-80">{step.hint}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
