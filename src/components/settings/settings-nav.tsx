"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Select } from "@/design-system";
import { useLanguage } from "@/components/language-provider";
import { useCurrentUser } from "@/hooks/use-current-user";
import { cn } from "@/lib/utils";
import { isActiveSettingsPath, settingsNavSections } from "./settings-nav-utils";

export function SettingsNav({ section: activeSection, getHref }: { section: string; getHref: (section: string) => string }) {
	const { t } = useLanguage();
	const router = useRouter();
	const user = useCurrentUser();
	const canManageMailboxes = user?.canManageMailboxes === true;
	const sections = settingsNavSections.map((section) => ({
		...section,
		items: section.items.filter((item) => !item.requiresMailboxAccess || canManageMailboxes),
	}));

	return (
		<>
		<nav aria-label={t("account.settings")} className="shrink-0 ps-4 pe-16 py-2 md:hidden">
			<Select
				aria-label={t("account.settings")}
				value={`/settings/${activeSection}`}
				onChange={(event) => router.replace(getHref(event.target.value.replace("/settings/", "")), { scroll: false })}
				containerClassName="w-full"
				className="h-11 text-base"
			>
				{sections.map((section) => (
					<optgroup key={section.labelKey} label={t(section.labelKey)}>
						{section.items.map((item) => <option key={item.href} value={item.href}>{t(item.labelKey)}</option>)}
					</optgroup>
				))}
			</Select>
		</nav>
		<div className="hidden w-56 shrink-0 flex-col gap-7 overflow-y-auto px-4 pb-6 pt-14 md:flex">
			{sections.map((section) => (
				<div key={section.labelKey} className="shrink-0 md:space-y-3">
					<h2 className="hidden px-4 text-xs font-semibold uppercase tracking-wide text-fg-muted md:block">
						{t(section.labelKey)}
					</h2>
					<nav aria-label={t(section.labelKey)} className="flex gap-px md:flex-col">
						{section.items.map((item) => {
							const active = isActiveSettingsPath(`/settings/${activeSection}`, item.href);
							return (
								<Link
									key={item.href}
									href={getHref(item.href.replace("/settings/", ""))}
									replace
									scroll={false}
									aria-current={active ? "page" : undefined}
									className={cn(
										"block whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
										active
											? "bg-accent-selected text-accent-strong"
											: "text-fg-secondary hover:bg-surface hover:text-fg",
									)}
								>
									{t(item.labelKey)}
								</Link>
							);
						})}
					</nav>
				</div>
			))}
		</div>
		</>
	);
}
