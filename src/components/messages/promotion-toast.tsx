"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Loader2 } from "@/components/icons";
import { ToastAction, ToastCard, ToastDismiss } from "@/design-system";
import { ToastStackItem } from "@/components/toast-stack";
import { useLanguage } from "@/components/language-provider";
import { applyAlwaysForSender } from "@/lib/promotions/move-client";
import { isToastPaused, remainingAfter } from "@/lib/promotions/move-utils";
import { cn } from "@/lib/utils";
import {
	dismissPromotionToast,
	getPromotionToast,
	subscribePromotionToast,
	type PromotionToastEntry,
} from "./promotion-toast-store";

/** Long enough to reach with the keyboard; hover or focus stops the countdown altogether (WCAG 2.2.1). */
const TOAST_DURATION_MS = 15_000;

function focusMainSurface() {
	const main = document.getElementById("main-content");
	if (!main) return;
	if (!main.hasAttribute("tabindex")) main.tabIndex = -1;
	main.focus({ preventScroll: true });
}

/** The result of "Move to Promotions / Inbox", with an optional "Always for <sender>" follow-up. */
export function PromotionToast() {
	const { t } = useLanguage();
	const toast = useSyncExternalStore(subscribePromotionToast, getPromotionToast, () => null);
	// One live region that is always mounted, so assistive technology announces each new message.
	const text = toast ? t(toast.copy.key, toast.copy.vars) : "";
	return (
		<>
			<div role={toast?.tone === "error" ? "alert" : "status"} aria-live={toast?.tone === "error" ? "assertive" : "polite"} aria-atomic="true" className="sr-only">
				{text && <span key={toast?.id + text}>{text}</span>}
			</div>
			{toast && <ToastBody key={toast.id} toast={toast} text={text} />}
		</>
	);
}

function ToastBody({ toast, text }: { toast: PromotionToastEntry; text: string }) {
	const { t } = useLanguage();
	const [holds, setHolds] = useState({ hover: false, focus: false });
	const paused = isToastPaused(holds) || !!toast.always?.working;
	const remaining = useRef(TOAST_DURATION_MS);
	// A new result (after "Always for ...") gets a fresh countdown.
	const stamp = `${toast.copy.key}:${!!toast.always}`;
	// Declared before the timer effect: on a change its cleanup runs first, then this reset, then the timer restarts.
	useEffect(() => {
		remaining.current = TOAST_DURATION_MS;
	}, [stamp]);

	useEffect(() => {
		if (paused) return;
		const startedAt = Date.now();
		const timer = window.setTimeout(() => dismissPromotionToast(toast.id), remaining.current);
		return () => {
			window.clearTimeout(timer);
			remaining.current = remainingAfter(remaining.current, startedAt, Date.now());
		};
	}, [paused, stamp, toast.id]);

	function dismiss() {
		dismissPromotionToast(toast.id);
		focusMainSurface();
	}

	const always = toast.always;
	return (
		<ToastStackItem>
			<ToastCard
				role="region"
				aria-label={t("promotions.toast.region")}
				tone={toast.tone === "error" ? "error" : toast.tone === "warn" ? "warn" : "success"}
				tabIndex={0}
				onPointerEnter={() => setHolds((current) => ({ ...current, hover: true }))}
				onPointerLeave={() => setHolds((current) => ({ ...current, hover: false }))}
				onFocusCapture={() => setHolds((current) => ({ ...current, focus: true }))}
				onBlurCapture={(event) => {
					const next = event.relatedTarget;
					if (!next || !event.currentTarget.contains(next as Node)) setHolds((current) => ({ ...current, focus: false }));
				}}
				onKeyDown={(event) => {
					if (event.key === "Escape") dismiss();
				}}
				actions={always && (
					<ToastAction
						aria-disabled={always.working || undefined}
						aria-label={t(always.target === "inbox" ? "promotions.always.labelInbox" : "promotions.always.labelPromotions", { sender: always.senderAddress })}
						onClick={() => { if (!always.working) void applyAlwaysForSender(toast.id, always); }}
						className={cn(always.working && "cursor-wait opacity-70")}
					>
						{always.working && <Loader2 className="size-4 shrink-0 motion-safe:animate-spin" aria-hidden="true" />}
						<span className="min-w-0 wrap-anywhere">{t("promotions.always.button", { sender: always.senderAddress })}</span>
					</ToastAction>
				)}
				dismiss={<ToastDismiss label={t("promotions.toast.dismiss")} onClick={dismiss} />}
			>
				{text}
			</ToastCard>
		</ToastStackItem>
	);
}
