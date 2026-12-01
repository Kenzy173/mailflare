"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import toast, { resolveValue, useToaster } from "react-hot-toast";
import { useLanguage } from "@/components/language-provider";
import { ToastCard, ToastDismiss, zLayer } from "@/design-system";
import { cn } from "@/lib/utils";

const ToastTarget = createContext<HTMLElement | null>(null);
const TOAST_OPTIONS = { removeDelay: 160, success: { duration: 3_500 }, error: { duration: 6_000 } };

function StandardToasts() {
	const { t } = useLanguage();
	const { toasts, handlers: { startPause, endPause } } = useToaster(TOAST_OPTIONS);
	const [hovered, setHovered] = useState(false);
	const [focused, setFocused] = useState(false);
	const [hidden, setHidden] = useState(false);
	const paused = hidden || (toasts.some((entry) => entry.visible) && (hovered || focused));
	const previousPause = useRef(false);

	useEffect(() => {
		const sync = () => setHidden(document.hidden);
		sync();
		document.addEventListener("visibilitychange", sync);
		return () => document.removeEventListener("visibilitychange", sync);
	}, []);

	useEffect(() => {
		if (previousPause.current === paused) return;
		previousPause.current = paused;
		if (paused) startPause();
		else endPause();
	}, [paused, startPause, endPause]);

	useEffect(() => {
		if (toasts.length) return;
		setHovered(false);
		setFocused(false);
	}, [toasts.length]);

	if (!toasts.length) return null;
	return (
		<div
			className="flex flex-col gap-2"
			onPointerEnter={(event) => { if (event.pointerType === "mouse") setHovered(true); }}
			onPointerLeave={() => setHovered(false)}
			onFocusCapture={() => setFocused(true)}
			onBlurCapture={(event) => {
				if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
			}}
		>
			{[...toasts].reverse().map((entry) => (
				<ToastCard
					key={entry.id}
					tone={entry.type === "error" || entry.type === "success" || entry.type === "loading" ? entry.type : "info"}
					data-toast-visible={entry.visible}
					inert={!entry.visible}
					onKeyDown={(event) => {
						if (event.key !== "Escape" || event.defaultPrevented) return;
						event.preventDefault();
						event.stopPropagation();
						toast.dismiss(entry.id);
					}}
					dismiss={<ToastDismiss label={t("notification.dismiss")} onClick={() => toast.dismiss(entry.id)} />}
				>
					<div {...entry.ariaProps} {...(entry.type === "error" ? { role: "alert", "aria-live": "assertive" } : {})}>
						{resolveValue(entry.message, entry)}
					</div>
				</ToastCard>
			))}
		</div>
	);
}

export function ToastStack({ children }: { children: ReactNode }) {
	const [target, setTarget] = useState<HTMLDivElement | null>(null);
	return (
		<ToastTarget.Provider value={target}>
			{children}
			<div className={cn("toast-viewport", zLayer.toast)} ref={setTarget} data-toast-stack>
				<StandardToasts />
			</div>
		</ToastTarget.Provider>
	);
}

/** Keep a toast's workflow in its own component while rendering it in the common stack. */
export function ToastStackItem({ children }: { children: ReactNode }) {
	const target = useContext(ToastTarget);
	return target ? createPortal(children, target) : children;
}
