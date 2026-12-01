import type { ReactNode } from "react";
import { AlertTriangle, Check } from "@/components/icons";

export const ROW_GRID = "grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-start gap-x-2.5 gap-y-1 rounded-md px-3 py-3 text-sm @2xl:grid-cols-[auto_minmax(7rem,11rem)_minmax(0,1fr)_auto]";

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
		<li className={`${ROW_GRID} border border-line-subtle ${surface ?? "bg-surface"} ${className}`}>
			{badge ?? <StatusBadge ok={ok} />}
			<div className="min-w-0 wrap-anywhere">
				<span className="block font-medium text-fg">{title}</span>
				{hint && <span className="block text-xs text-fg-muted">{hint}</span>}
			</div>
			<div className="col-start-2 min-w-0 wrap-anywhere text-fg-muted @2xl:col-start-auto">{children}</div>
			{action && <div className="col-start-2 flex min-w-0 flex-wrap items-center gap-2 @2xl:col-start-auto">{action}</div>}
		</li>
	);
}
