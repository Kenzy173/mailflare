"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Bot, ChevronRight, Globe2, KeyRound, Mail, Palette, Route, Settings, ShieldAlert, UserPlus, Users } from "@/components/icons";
import { AdminUpdateCard } from "@/components/admin-update-card";
import { useLanguage } from "@/components/language-provider";
import { useSelfHostedFeatures } from "@/components/providers";
import { Button, PageHeader, Panel, Skeleton } from "@/design-system";
import { useCurrentUser } from "@/hooks/use-current-user";
import { authFetch } from "@/lib/auth/client";
import type { TranslationKey } from "@/lib/i18n/types";

type Resource = "mailboxes" | "domains" | "accounts";

const resources = [
	{ name: "mailboxes", label: "admin.nav.mailboxes", icon: Mail },
	{ name: "domains", label: "admin.nav.domains", icon: Globe2 },
	{ name: "accounts", label: "admin.nav.accounts", icon: Users },
] as const;

const settings = [
	{ href: "/deliverability", label: "admin.nav.deliverability", icon: ShieldAlert, permission: "domains" },
	{ href: "/routing", label: "admin.nav.routing", icon: Route, permission: "domains" },
	{ href: "/general", label: "admin.nav.general", icon: Settings, permission: "primary" },
	{ href: "/agent", label: "admin.nav.agent", icon: Bot, permission: "primary" },
	{ href: "/api-keys", label: "admin.nav.apiKeys", icon: KeyRound, permission: "primary" },
	{ href: "/branding", label: "admin.nav.branding", icon: Palette, permission: "primary" },
] as const;

function ResourceCard({ name, label, icon: Icon, userId, showCount }: { name: Resource; label: TranslationKey; icon: typeof Mail; userId: string; showCount: boolean }) {
	const { t, locale } = useLanguage();
	const count = useQuery({
		queryKey: ["admin-overview", userId, name],
		queryFn: async ({ signal }) => {
			const response = await authFetch(`/api/${name}`, { signal });
			if (!response.ok) throw new Error(`Could not load ${name}`);
			const data: Partial<Record<Resource, unknown[]>> = await response.json();
			if (!Array.isArray(data[name])) throw new Error(`Invalid ${name} response`);
			return data[name].length;
		},
		enabled: showCount,
		staleTime: 0,
		retry: false,
	});

	return (
		<Panel asChild padding="none">
			<Link href={`/${name}`} className="group flex min-h-20 items-center gap-3 p-3 transition-colors focus-visible:outline-2 focus-visible:outline-focus @min-[33rem]:min-h-28 @min-[33rem]:items-start @min-[33rem]:p-4">
				<span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent-tint text-accent-strong">
					<Icon size={18} aria-hidden="true" />
				</span>
				<span className="flex min-w-0 flex-1 items-center justify-between gap-2 @min-[33rem]:flex-col @min-[33rem]:items-start">
					<span className="break-words text-sm font-medium text-fg-muted">{t(label)}</span>
					{showCount && (count.isPending ? (
						<Skeleton className="h-7 w-10" aria-label={t("common.loading")} />
					) : (
						<span className="text-xl font-semibold tabular-nums text-fg @min-[33rem]:text-2xl" data-admin-count={name}>
							{count.data === undefined ? "—" : new Intl.NumberFormat(locale).format(count.data)}
						</span>
					))}
				</span>
				<ChevronRight size={16} aria-hidden="true" className="shrink-0 text-fg-muted group-hover:text-fg @min-[33rem]:mt-1 rtl:rotate-180" />
			</Link>
		</Panel>
	);
}

export default function AdminSettingsPage() {
	const { t } = useLanguage();
	const user = useCurrentUser();
	const selfHostedFeatures = useSelfHostedFeatures();
	const canManageDomains = user?.isPrimaryAdmin || user?.canManageDomains;
	const canCreateAccount = selfHostedFeatures && (user?.isPrimaryAdmin || user?.canManageUsers);
	const visibleSettings = settings.filter(({ permission }) => permission === "domains" ? canManageDomains : user?.isPrimaryAdmin);

	return (
		<div className="@container space-y-6">
			<PageHeader
				title={t("admin.title")}
				description={t("admin.description")}
				actions={canCreateAccount && (
					<Button asChild className="min-h-11">
						<Link href="/accounts?create=1"><UserPlus size={18} aria-hidden="true" />{t("accounts.new")}</Link>
					</Button>
				)}
			/>
			{user && (
				<div className="grid gap-3 @min-[33rem]:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] @min-[33rem]:gap-4">
					{resources.map((resource) => {
						if (resource.name === "domains" && !canManageDomains) return null;
						return <ResourceCard key={resource.name} {...resource} userId={user.id} showCount={resource.name !== "accounts" || selfHostedFeatures} />;
					})}
				</div>
			)}
			{visibleSettings.length > 0 && (
				<div className="grid items-start gap-4 @min-[44rem]:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
					<Panel asChild padding="none">
						<section aria-labelledby="admin-settings-title">
							<h2 id="admin-settings-title" className="border-b border-line px-4 py-3.5 text-base font-semibold text-fg">{t("account.settings")}</h2>
							<ul className="divide-y divide-line-subtle">
								{visibleSettings.map(({ href, label, icon: Icon }) => (
									<li key={href}>
										<Link href={href} className="flex min-h-11 items-center gap-3 px-4 py-2.5 text-sm font-medium text-fg transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus">
											<Icon size={17} className="shrink-0 text-fg-muted" aria-hidden="true" />
											<span className="min-w-0 flex-1">{t(label)}</span>
											<ChevronRight size={16} className="shrink-0 text-fg-muted rtl:rotate-180" aria-hidden="true" />
										</Link>
									</li>
								))}
							</ul>
						</section>
					</Panel>
					{user?.isPrimaryAdmin && <AdminUpdateCard />}
				</div>
			)}
		</div>
	);
}
