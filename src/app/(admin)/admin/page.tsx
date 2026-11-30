"use client";

import Link from "next/link";
import { Bot, ChevronRight, Globe2, KeyRound, Mail, Palette, UserPlus, Users } from "@/components/icons";
import { AdminUpdateCard } from "@/components/admin-update-card";
import { useLanguage } from "@/components/language-provider";
import { useSelfHostedFeatures } from "@/components/providers";
import { Button, List, ListRow, PageHeader, SectionHeading } from "@/design-system";
import { useCurrentUser } from "@/hooks/use-current-user";
import type { TranslationKey } from "@/lib/i18n/types";

type AdminSection = {
	href: string;
	titleKey: TranslationKey;
	descriptionKey: TranslationKey;
	icon: typeof Bot;
	permission?: "primary" | "domains";
};

const groups: { titleKey: TranslationKey; sections: AdminSection[] }[] = [
	{
		titleKey: "admin.nav.email",
		sections: [
			{ href: "/mailboxes", titleKey: "admin.nav.mailboxes", descriptionKey: "admin.section.mailboxes", icon: Mail },
			{ href: "/domains", titleKey: "admin.nav.domains", descriptionKey: "admin.section.domains", icon: Globe2, permission: "domains" },
		],
	},
	{
		titleKey: "admin.nav.administration",
		sections: [
			{ href: "/accounts", titleKey: "admin.nav.accounts", descriptionKey: "accounts.description", icon: Users },
			{ href: "/agent", titleKey: "admin.nav.agent", descriptionKey: "admin.section.agent", icon: Bot, permission: "primary" },
			{ href: "/api-keys", titleKey: "admin.section.apiKeysTitle", descriptionKey: "admin.section.apiKeys", icon: KeyRound, permission: "primary" },
		],
	},
	{
		titleKey: "admin.nav.product",
		sections: [
			{ href: "/branding", titleKey: "admin.nav.branding", descriptionKey: "admin.section.branding", icon: Palette, permission: "primary" },
		],
	},
];

export default function AdminSettingsPage() {
	const { t } = useLanguage();
	const user = useCurrentUser();
	const selfHostedFeatures = useSelfHostedFeatures();
	const canCreateAccount = selfHostedFeatures && (user?.isPrimaryAdmin || user?.canManageUsers);

	function canSee(section: AdminSection) {
		return !section.permission || user?.isPrimaryAdmin || (section.permission === "domains" && user?.canManageDomains);
	}

	return (
		<div className="@container space-y-5 md:space-y-8">
			<div className="flex flex-wrap items-start justify-between gap-4">
				<PageHeader title={t("admin.title")} description={t("admin.description")} />
				{canCreateAccount && (
					<Button asChild className="min-h-11 shrink-0 max-sm:hidden">
						<Link href="/accounts?create=1"><UserPlus size={18} aria-hidden="true" />{t("accounts.new")}</Link>
					</Button>
				)}
			</div>
			<div className="grid items-start gap-5 @min-[42rem]:grid-cols-2 @min-[42rem]:gap-6">
				{groups.map((group) => {
					const sections = group.sections.filter(canSee);
					if (!sections.length) return null;
					return (
						<section key={group.titleKey} className="space-y-2">
							<SectionHeading title={t(group.titleKey)} className="px-1 [&_h2]:text-sm [&_h2]:text-fg-muted" />
							<List className="gap-px overflow-hidden rounded-2xl border border-line bg-line-subtle [&>*:first-child]:rounded-t-none [&>*:last-child]:rounded-b-none">
								{sections.map(({ href, titleKey, descriptionKey, icon: Icon }) => (
									<ListRow key={href} asChild className="min-h-16 gap-3 rounded-none bg-surface px-3 py-3 transition-colors hover:bg-surface-muted active:bg-accent-tint focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus sm:px-4">
										<Link href={href}>
											<span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-tint text-accent-strong">
												<Icon size={20} aria-hidden="true" />
											</span>
											<span className="min-w-0 flex-1">
												<span className="block text-sm font-semibold text-fg @min-[42rem]:text-base">{t(titleKey)}</span>
												<span className="mt-0.5 block text-xs leading-normal text-fg-muted @min-[42rem]:text-sm">{t(descriptionKey)}</span>
											</span>
											<ChevronRight size={18} className="shrink-0 text-fg-muted rtl:rotate-180" aria-hidden="true" />
										</Link>
									</ListRow>
								))}
							</List>
						</section>
					);
				})}
				{user?.isPrimaryAdmin && <AdminUpdateCard />}
			</div>
		</div>
	);
}
