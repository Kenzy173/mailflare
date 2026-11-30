"use client";

import clsx from "clsx";
import { Menu } from "@/components/icons";
import Link from "next/link";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { useSidebar } from "./sidebar-state";
import { useLanguage } from "./language-provider";
import { useBranding } from "./branding-provider";
import { Button } from "@/design-system";

export function SidebarAside({ children, className }: { children: ReactNode; className?: string }) {
	const { mobile, mobileOpen, toggle } = useSidebar();
	const hidden = mobile && !mobileOpen;

	useEffect(() => {
		if (!mobile || !mobileOpen) return;
		function onKeyDown(event: KeyboardEvent) {
			if (event.key !== "Escape") return;
			toggle();
			document.querySelector<HTMLElement>("[data-mobile-menu]")?.focus();
		}
		document.addEventListener("keydown", onKeyDown);
		return () => document.removeEventListener("keydown", onKeyDown);
	}, [mobile, mobileOpen, toggle]);

	return (
		<>
			<div
				onClick={toggle}
				aria-hidden="true"
				className={clsx("fixed inset-0 z-[100] bg-black/40 transition-opacity duration-200 ease-out motion-reduce:transition-none md:hidden", mobileOpen ? "opacity-100" : "pointer-events-none opacity-0")}
			/>
			<aside
				aria-hidden={hidden}
				inert={hidden}
				className={clsx(
					"fixed inset-y-0 left-0 z-[110] w-[min(85vw,300px)] pb-[env(safe-area-inset-bottom)] md:pb-0 min-h-0 min-w-0 bg-[#f6f8fc] transition-transform duration-200 ease-out motion-reduce:transition-none",
					"md:relative md:z-30 md:w-[var(--sidebar-width)] md:translate-x-0 md:shadow-none",
					mobileOpen ? "translate-x-0 shadow-xl" : "-translate-x-full",
					className,
				)}
			>
				{children}
			</aside>
		</>
	);
}

export function MobileMenuButton({ className, showHomeLink = true }: { className?: string; showHomeLink?: boolean }) {
	const { t } = useLanguage();
	const branding = useBranding();
	const { mobile, mobileOpen, toggle } = useSidebar();
	if (!mobile) return null;
	return (
		<>
			<Button type="button" size="icon" variant="ghost" data-mobile-menu onClick={toggle} aria-label={t("navigation.openMenu")} aria-expanded={mobileOpen} className={clsx("flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-fg-secondary md:hidden", className)}>
				<Menu size={20} />
			</Button>
			{showHomeLink && <Link href="/inbox" aria-label={t("navigation.inbox")} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-canvas-hover md:hidden">
				<img src={branding.iconUrl} height={28} width={28} alt="" />
			</Link>}
		</>
	);
}

// Phone top bar for pages without a header of their own: menu button, then the page title.
export function MobileTopBar({ title }: { title?: string }) {
	return (
		<div className="flex h-16 min-w-0 flex-1 items-center gap-1 ps-2 md:hidden">
			<MobileMenuButton />
			{title && <p aria-hidden="true" className="min-w-0 truncate text-base font-medium text-fg">{title}</p>}
		</div>
	);
}
