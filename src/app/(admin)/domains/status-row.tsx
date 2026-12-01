import type { ReactNode } from "react";
import { AlertTriangle, Check } from "@/components/icons";

export const ROW_GRID = "grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-2.5 gap-y-1 rounded-md px-3 py-3 text-sm sm:grid-cols-[auto_minmax(7rem,11rem)_minmax(0,1fr)_auto] sm:items-start";

export function StatusBadge({ ok, tone = "red" }: { ok: boolean; tone?: "red" | "neutral" }) {
	if (ok) {
		return (
			<span className="flex size-5 items-center justify-center text-success">
				<Check className="size-4" aria-hidden="true" />
			</span>
		);
	}
	return (
		<span className="flex size-5 items-center justify-center">
			<AlertTriangle aria-hidden="true" className={`h-4 w-4 ${tone === "red" ? "text-danger" : "text-fg-subtle"}`} />
		</span>
	);
}

/** An icon-left status line shared by the domain setup and sending setup lists. */
export function StatusRow({ ok, title, hint, children, action, className = "", badge, surface }: { ok: boolean; title: ReactNode; hint: string; children?: ReactNode; action?: ReactNode; className?: string; /** Replace the pass/fail icon and colours, for rows that are not simply right or wrong. */ badge?: ReactNode; surface?: string }) {
	return (
		<li className={`${ROW_GRID} ${surface ?? (ok ? "bg-surface-subtle text-fg-secondary" : "bg-warning-tint text-fg-secondary")} ${className}`}>
			{badge ?? <StatusBadge ok={ok} />}
			<span className="min-w-0">
				<span className="block font-medium text-fg">{title}</span>
				<span className="block text-xs text-fg-muted">{hint}</span>
			</span>
			<span className="col-start-2 min-w-0 wrap-anywhere text-fg-muted sm:col-start-auto">{children}</span>
			{action && <span className="col-start-2 flex flex-wrap items-center gap-2 sm:col-start-auto">{action}</span>}
		</li>
	);
}
