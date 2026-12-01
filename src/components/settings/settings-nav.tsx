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
	const canManageMailboxes = !!(user?.isPrimaryAdmin || user?.canManageMailboxes);
	const sections = settingsNavSections.map((section) => ({
		...section,
		items: section.items.filter((item) => !item.requiresMailboxAccess || canManageMailboxes),
	}));

	return (
		<>
		<nav aria-label={t("settings.nav.menu")} className="shrink-0 border-b border-line bg-surface px-4 py-2 md:hidden">
			<Select
				aria-label={t("settings.nav.menu")}
				value={`/settings/${activeSection}`}
				onChange={(event) => router.replace(getHref(event.target.value.replace("/settings/", "")), { scroll: false })}
				containerClassName="w-full border-line bg-surface"
				className="min-h-11 text-base"
			>
				{sections.map((section) => (
					<optgroup key={section.labelKey} label={t(section.labelKey)}>
						{section.items.map((item) => <option key={item.href} value={item.href}>{t(item.labelKey)}</option>)}
					</optgroup>
				))}
			</Select>
		</nav>
		<div className="hidden w-48 max-w-1/4 shrink-0 flex-col gap-4 overflow-y-auto overscroll-contain border-e border-line bg-surface-subtle px-2 py-4 md:flex lg:w-52">
			{sections.map((section) => (
				<div key={section.labelKey} className="shrink-0 space-y-1.5">
					<h2 className="px-3 text-xs font-medium text-fg-muted">
						{t(section.labelKey)}
					</h2>
					<nav aria-label={t(section.labelKey)} className="space-y-0.5">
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
										"relative flex min-h-9 items-center rounded-md px-3 py-1.5 text-sm wrap-anywhere transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus active:bg-surface-strong",
										active
											? "bg-surface-muted font-semibold text-fg before:absolute before:start-0 before:top-1/2 before:h-4 before:w-0.5 before:-translate-y-1/2 before:rounded-full before:bg-primary"
											: "text-fg-secondary hover:bg-surface-muted hover:text-fg",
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
