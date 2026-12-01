"use client";

import { AlertCircle, AlertTriangle, CheckCircle2, Info, Loader2, X } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { Button, type ButtonProps } from "../primitives/button";

const tones = {
	info: { icon: Info, className: "bg-accent-tint text-accent-strong" },
	success: { icon: CheckCircle2, className: "bg-success-tint text-success" },
	error: { icon: AlertCircle, className: "bg-danger-tint text-danger-strong" },
	warn: { icon: AlertTriangle, className: "bg-warning-tint text-warning" },
	loading: { icon: Loader2, className: "bg-surface-muted text-fg-secondary" },
};

interface ToastCardProps extends ComponentPropsWithoutRef<"div"> {
	tone?: keyof typeof tones;
	icon?: typeof Info;
	actions?: ReactNode;
	inlineActions?: boolean;
	dismiss?: ReactNode;
}

/** A status card with room for wrapping text and optional follow-up actions. */
export function ToastCard({ tone = "info", icon, actions, inlineActions, dismiss, children, className, ...props }: ToastCardProps) {
	const { icon: StatusIcon, className: statusClass } = tones[tone];
	const Icon = icon ?? StatusIcon;
	return (
		<div
			data-toast-card
			className={cn(
				"pointer-events-auto grid items-center gap-x-3 rounded-xl border border-line bg-surface px-3 py-2.5 text-sm text-fg shadow-md focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus",
				inlineActions ? "grid-cols-[auto_minmax(0,1fr)_auto_auto]" : "grid-cols-[auto_minmax(0,1fr)_auto]",
				className,
			)}
			{...props}
		>
			<span className={cn("mt-0.5 flex size-7 items-center justify-center rounded-lg", statusClass)} aria-hidden="true">
				<Icon className={cn("size-4", tone === "loading" && "motion-safe:animate-spin")} />
			</span>
			<div className="min-w-0 wrap-anywhere py-1 font-medium">{children}</div>
			{dismiss && <div className="col-span-1 col-end-[-1] row-start-1 -me-1">{dismiss}</div>}
			{actions && (
				<div className={cn(
					"flex min-w-0 flex-wrap items-center gap-1",
					inlineActions ? "col-start-3 row-start-1 max-w-24 justify-end" : "col-start-2 col-end-4 pb-0.5",
				)}>
					{actions}
				</div>
			)}
		</div>
	);
}

export function ToastAction({ className, ...props }: ButtonProps) {
	return <Button type="button" variant="ghost" size="icon" className={cn("h-auto min-h-8 max-w-full whitespace-normal wrap-anywhere px-2.5 py-1 text-start text-xs font-semibold text-accent-strong hover:bg-accent-tint active:bg-accent-selected focus-visible:ring-focus focus-visible:ring-offset-0 max-md:min-h-11", className)} {...props} />;
}

export function ToastDismiss({ label, ...props }: Omit<ButtonProps, "children"> & { label: string }) {
	return (
		<Button type="button" variant="ghost" size="icon" aria-label={label} className="size-8 text-fg-muted hover:bg-surface-muted hover:text-fg active:bg-surface-strong focus-visible:ring-focus focus-visible:ring-offset-0 max-md:size-11" {...props}>
			<X className="size-4" aria-hidden="true" />
		</Button>
	);
}
