"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ChevronRight, Globe2, Mail, Plus, Users } from "@/components/icons";
import { AdminUpdateCard } from "@/components/admin-update-card";
import { useLanguage } from "@/components/language-provider";
import { useSelfHostedFeatures } from "@/components/providers";
import { Button, PageHeader, Panel, SectionHeading, Skeleton } from "@/design-system";
import { useCurrentUser } from "@/hooks/use-current-user";
import { authFetch } from "@/lib/auth/client";

const resources = [
	{ name: "mailboxes", label: "admin.nav.mailboxes", icon: Mail },
	{ name: "domains", label: "admin.nav.domains", icon: Globe2 },
	{ name: "accounts", label: "admin.nav.accounts", icon: Users },
] as const;

type Resource = (typeof resources)[number];

function ResourceRow({ name, label, icon: Icon, userId, showCount }: Resource & { userId: string; showCount: boolean }) {
	const { t, locale } = useLanguage();
	const count = useQuery({
		queryKey: ["admin-overview", userId, name],
		queryFn: async ({ signal }) => {
			const response = await authFetch(`/api/${name}`, { signal });
			if (!response.ok) throw new Error(`Could not load ${name}`);
			const data: Partial<Record<Resource["name"], unknown[]>> = await response.json();
			if (!Array.isArray(data[name])) throw new Error(`Invalid ${name} response`);
			return data[name].length;
		},
		enabled: showCount,
		staleTime: 0,
		retry: false,
	});

	return (
		<li>
			<Link
				href={`/${name}`}
				className="group flex min-h-14 items-center gap-3 px-4 py-2 text-sm text-fg transition-colors duration-150 hover:bg-surface-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus active:bg-accent-tint"
			>
				<Icon size={18} className="shrink-0 text-fg-muted" aria-hidden="true" />
				<span className="min-w-0 flex-1 break-words font-medium">{t(label)}</span>
				{showCount && (
					count.isPending ? (
						<>
							<Skeleton className="h-4 w-8 shrink-0 motion-reduce:animate-none" aria-hidden="true" />
							<span className="sr-only">{t("common.loading")}</span>
						</>
					) : count.data === undefined ? (
						<span className="max-w-1/2 text-end text-xs text-fg-muted">{t("admin.overview.countUnavailable")}</span>
					) : (
						<span className="shrink-0 font-medium tabular-nums text-fg-secondary" data-admin-count={name}>
							{new Intl.NumberFormat(locale).format(count.data)}
						</span>
					)
				)}
				<ChevronRight size={16} className="shrink-0 text-fg-muted group-hover:text-fg rtl:rotate-180" aria-hidden="true" />
			</Link>
		</li>
	);
}

export default function AdminSettingsPage() {
	const { t } = useLanguage();
	const user = useCurrentUser();
	const selfHostedFeatures = useSelfHostedFeatures();
	const canManageDomains = user?.isPrimaryAdmin || user?.canManageDomains;
	const canCreateAccount = selfHostedFeatures && (user?.isPrimaryAdmin || user?.canManageUsers);

	return (
		<div className="@container max-w-5xl space-y-6 md:space-y-8">
			<PageHeader
				title={t("admin.nav.overview")}
				className="items-center"
				actions={canCreateAccount && (
					<Button asChild className="motion-safe:transition-[background-color,scale] motion-safe:duration-150 motion-safe:active:scale-98">
						<Link href="/accounts?create=1"><Plus size={16} aria-hidden="true" />{t("accounts.new")}</Link>
					</Button>
				)}
			/>
			{user && (
				<div className="grid items-start gap-x-8 gap-y-7 @3xl:grid-cols-5">
					<section aria-label={t("admin.overview.resources")} className="min-w-0 space-y-3 @3xl:col-span-3">
						<SectionHeading title={t("admin.overview.resources")} className="[&_h2]:text-base" />
						<Panel asChild padding="none" className="divide-y divide-line-subtle overflow-hidden">
							<ul>
								{resources.filter(({ name }) => name !== "domains" || canManageDomains).map((resource) => (
									<ResourceRow
										key={resource.name}
										{...resource}
										userId={user.id}
										showCount={resource.name !== "accounts" || selfHostedFeatures}
									/>
								))}
							</ul>
						</Panel>
					</section>
					{user.isPrimaryAdmin && <AdminUpdateCard className="@3xl:col-span-2" />}
				</div>
			)}
		</div>
	);
}
