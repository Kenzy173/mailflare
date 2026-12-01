"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ChevronDown, ChevronRight, Inbox, Menu, X } from "@/components/icons";
import { Button, Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/design-system";
import { cn } from "@/lib/utils";
import type { TranslationKey } from "@/lib/i18n/types";
import type { AdminNavigationState } from "./admin-navigation";
import { useBranding } from "./branding-provider";
import { useLanguage } from "./language-provider";
import { SidebarFooter } from "./sidebar-footer";
import { useMediaQuery } from "./sidebar-mobile-utils";

const navLinkClass = "relative flex min-h-11 min-w-0 items-center gap-2.5 rounded-md px-3 py-2 text-sm text-fg-secondary transition-colors duration-150 hover:bg-surface-muted hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus active:bg-surface-strong xl:min-h-9";
const currentClass = "bg-surface-muted font-semibold text-fg before:absolute before:start-0 before:top-1/2 before:h-4 before:w-0.5 before:-translate-y-1/2 before:rounded-full before:bg-primary";

type RouteLinkProps = {
	href: string;
	labelKey: TranslationKey;
	icon?: typeof Menu;
	selected?: boolean;
	current?: boolean;
	inDrawer?: boolean;
};

function RouteLink({ href, labelKey, icon: Icon, selected, current, inDrawer }: RouteLinkProps) {
	const { t } = useLanguage();
	const link = (
		<Link href={href} aria-current={current ? "page" : selected ? "location" : undefined} className={cn(navLinkClass, selected && currentClass)}>
			{Icon && <Icon size={16} className={cn("shrink-0", Icon === ArrowLeft && "rtl:rotate-180")} aria-hidden="true" />}
			<span className="min-w-0 wrap-anywhere">{t(labelKey)}</span>
		</Link>
	);
	return inDrawer ? <DialogClose asChild>{link}</DialogClose> : link;
}

function SectionLinks({ navigation, inDrawer }: { navigation: AdminNavigationState; inDrawer?: boolean }) {
	if (navigation.accountLinks.length > 0) {
		return (
			<>
				<div className="mb-2 border-b border-line-subtle pb-2">
					<RouteLink href="/accounts" labelKey="accountSettings.allAccounts" icon={ArrowLeft} inDrawer={inDrawer} />
				</div>
				{navigation.accountLinks.map((link) => (
					<RouteLink key={link.href} {...link} current={link.href === navigation.pathname} selected={link.href === navigation.pathname} inDrawer={inDrawer} />
				))}
			</>
		);
	}
	return navigation.activeGroup?.routes.map((route) => (
		<RouteLink key={route.href} {...route} icon={undefined} current={route.href === navigation.pathname} selected={route.href === navigation.activeSection?.href} inDrawer={inDrawer} />
	));
}

export function AdminNav({ navigation }: { navigation: AdminNavigationState }) {
	const { t } = useLanguage();
	const { iconUrl } = useBranding();
	const { activeGroup, accountId, visibleGroups } = navigation;
	const sectionLabel = accountId ? "accountSettings.title" : activeGroup?.labelKey;
	const showSection = activeGroup?.id === "email" || activeGroup?.id === "administration";

	return (
		<div className="hidden min-h-0 shrink-0 xl:flex">
			<div className="flex w-44 flex-col border-e border-line bg-surface">
				<Link href="/inbox" aria-label={t("navigation.inbox")} className="flex h-16 shrink-0 items-center gap-2 border-b border-line px-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus">
					<img src={iconUrl} alt="" width={28} height={28} className="shrink-0" />
					<span className="truncate text-base font-semibold text-fg">{t("account.admin")}</span>
				</Link>
				<nav aria-label={t("admin.nav.sections")} className="min-h-0 flex-1 space-y-0.5 overflow-y-auto overscroll-contain px-2 py-3">
					{visibleGroups.map(({ id, labelKey, icon, routes }) => (
						<RouteLink key={id} href={routes[0].href} labelKey={labelKey} icon={icon} selected={id === activeGroup?.id} current={!showSection && id === activeGroup?.id} />
					))}
				</nav>
				<div className="border-t border-line pb-3"><SidebarFooter /></div>
			</div>
			{showSection && sectionLabel && (
				<nav aria-label={t(sectionLabel)} className="flex w-56 min-w-0 flex-col border-e border-line bg-surface-subtle">
					<div className="flex h-16 shrink-0 items-center border-b border-line px-5 text-sm font-semibold text-fg">{t(sectionLabel)}</div>
					<div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto overscroll-contain px-2 py-3">
						<SectionLinks navigation={navigation} />
					</div>
				</nav>
			)}
		</div>
	);
}

export function AdminMenu({ navigation }: { navigation: AdminNavigationState }) {
	const { t } = useLanguage();
	const wide = useMediaQuery("(min-width: 80rem)");
	const [openedOn, setOpenedOn] = useState<string | null>(null);
	const { pathname, activeGroup, activeSection, visibleGroups, accountId } = navigation;
	const open = !wide && openedOn === pathname;
	if (openedOn !== null && !open) setOpenedOn(null);

	return (
		<Dialog open={open} onOpenChange={(nextOpen) => setOpenedOn(nextOpen ? pathname : null)}>
			<DialogTrigger asChild>
				<Button type="button" variant="ghost" size="icon" className="size-11 shrink-0 rounded-lg xl:hidden" aria-label={t("navigation.openMenu")}>
					<Menu size={20} aria-hidden="true" />
				</Button>
			</DialogTrigger>
			<DialogContent placement="start" aria-describedby={undefined} showCloseButton={false} className="admin-menu-drawer safe-area flex flex-col">
				<div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-3">
					<DialogTitle className="px-2">{t("admin.nav.sections")}</DialogTitle>
					<DialogClose asChild>
						<Button type="button" variant="ghost" size="icon" className="size-11 rounded-lg" aria-label={t("navigation.close")}>
							<X size={20} aria-hidden="true" />
						</Button>
					</DialogClose>
				</div>
				<nav aria-label={t("admin.nav.sections")} className="min-h-0 flex-1 space-y-0.5 overflow-y-auto overscroll-contain px-2 py-3">
					{visibleGroups.map((group) => {
						const { id, icon: Icon, labelKey, routes } = group;
						const selected = id === activeGroup?.id;
						if (id !== "email" && id !== "administration") {
							return <RouteLink key={id} href={routes[0].href} labelKey={labelKey} icon={Icon} selected={selected} current={selected} inDrawer />;
						}
						return (
							<details key={id} open={selected} className="group">
								<summary className={cn(navLinkClass, "cursor-pointer list-none [&::-webkit-details-marker]:hidden", selected && "font-semibold text-fg")}>
									<Icon size={16} className="shrink-0" aria-hidden="true" />
									<span className="min-w-0 flex-1 wrap-anywhere">{t(selected && accountId ? "accountSettings.title" : labelKey)}</span>
									<ChevronDown size={15} className="shrink-0 group-open:rotate-180" aria-hidden="true" />
								</summary>
								<div className="ms-5 space-y-0.5 border-s border-line ps-2">
									{selected && accountId ? <SectionLinks navigation={navigation} inDrawer /> : routes.map((route) => (
										<RouteLink key={route.href} {...route} icon={undefined} selected={route.href === activeSection?.href} current={route.href === pathname} inDrawer />
									))}
								</div>
							</details>
						);
					})}
				</nav>
				<div className="shrink-0 border-t border-line p-2">
					<RouteLink href="/inbox" labelKey="navigation.inbox" icon={Inbox} inDrawer />
					<SidebarFooter onOpenShortcuts={() => setOpenedOn(null)} />
				</div>
			</DialogContent>
		</Dialog>
	);
}

export function AdminBreadcrumbs({ navigation }: { navigation: AdminNavigationState }) {
	const { t } = useLanguage();
	const { activeGroup, activeSection, detailKey, route } = navigation;
	const currentKey = detailKey ?? route?.labelKey;
	const showGroup = activeGroup?.id === "email" || activeGroup?.id === "administration";
	const showParent = activeSection && (detailKey || route?.parentHref);
	const separator = <ChevronRight size={14} className="shrink-0 rtl:rotate-180" aria-hidden="true" />;
	const crumbClass = "min-w-0 truncate rounded-md px-1 py-2 hover:bg-surface-muted focus-visible:outline-focus";

	return (
		<nav aria-label={t("admin.nav.breadcrumbs")} className="flex min-w-0 flex-1 items-center gap-1.5 text-sm text-fg-muted">
			<Link href="/admin" className={cn(crumbClass, "shrink-0 font-medium text-fg-secondary")}>
				{t("account.admin")}
			</Link>
			{showGroup && (
				<span className="hidden min-w-0 items-center gap-1.5 sm:flex">
					{separator}
					<Link href={activeGroup.routes[0].href} className={crumbClass}>{t(activeGroup.labelKey)}</Link>
				</span>
			)}
			{showParent && (
				<span className="hidden min-w-0 items-center gap-1.5 sm:flex">
					{separator}
					<Link href={activeSection.href} className={crumbClass}>{t(activeSection.labelKey)}</Link>
				</span>
			)}
			{currentKey && (
				<>
					{separator}
					<span className="min-w-0 truncate font-medium text-fg" aria-current="page">{t(currentKey)}</span>
				</>
			)}
		</nav>
	);
}
