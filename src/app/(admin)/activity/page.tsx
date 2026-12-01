"use client";

import { useQuery } from "@tanstack/react-query";
import { LogIn, LogOut } from "@/components/icons";
import { useLanguage } from "@/components/language-provider";
import { PageHeader, Panel, Skeleton } from "@/design-system";
import { fetchActivity, formatActivityDate, getActivityLabel, getActivityMetadata } from "./utils";

const rowLayout = "grid min-w-0 gap-2 px-4 py-3 sm:grid-cols-[minmax(6rem,1fr)_minmax(0,2fr)_minmax(0,2fr)_minmax(0,1.5fr)] sm:gap-4 sm:px-5";

export default function ActivityPage() {
	const { t } = useLanguage();
	const activity = useQuery({
		queryKey: ["activity"],
		queryFn: fetchActivity,
	});
	const logs = activity.data ?? [];

	return (
		<div className="space-y-6">
			<PageHeader title={t("activity.title")} description={t("activity.description")} />
			<Panel asChild padding="none" className="overflow-hidden">
				<section aria-label={t("activity.title")} aria-busy={activity.isLoading}>
					{activity.isError && <p role="alert" className="px-4 py-4 text-sm text-danger">{t("activity.loadFailed")}</p>}
					{activity.isLoading && (
						<div className="divide-y divide-line-subtle" aria-label={t("common.loading")}>
							{Array.from({ length: 3 }, (_, index) => (
								<div key={index} className={rowLayout} aria-hidden="true">
									<Skeleton className="h-4 w-20 max-w-full motion-reduce:animate-none" />
									<Skeleton className="h-4 w-36 max-w-full motion-reduce:animate-none" />
									<Skeleton className="hidden h-4 w-28 max-w-full motion-reduce:animate-none sm:block" />
									<Skeleton className="hidden h-4 w-32 max-w-full motion-reduce:animate-none sm:block" />
								</div>
							))}
						</div>
					)}
					{!activity.isLoading && !activity.isError && logs.length === 0 && (
						<p className="px-4 py-4 text-sm text-fg-muted sm:px-5">{t("activity.none")}</p>
					)}
					{logs.length > 0 && (
						<>
							<div className={`${rowLayout} hidden border-b border-line-subtle bg-surface-subtle text-xs font-medium text-fg-muted sm:grid`} aria-hidden="true">
								<span>{t("activity.col.activity")}</span>
								<span>{t("activity.col.user")}</span>
								<span>{t("activity.col.device")}</span>
								<span>{t("activity.col.time")}</span>
							</div>
							<ul className="divide-y divide-line-subtle">
								{logs.map((log) => {
									const metadata = getActivityMetadata(log);
									const Icon = log.action === "auth.logout" ? LogOut : LogIn;
									return (
										<li key={log.id} className={`${rowLayout} text-sm`}>
											<span className="flex min-w-0 items-start gap-2 font-medium text-fg">
												<Icon size={15} className="mt-0.5 shrink-0 text-fg-muted" aria-hidden="true" />
												{getActivityLabel(log.action, t)}
											</span>
											<span className="min-w-0 wrap-anywhere">
												<span className="block text-fg">{log.actorEmail ?? t("activity.unknownEmail")}</span>
												<span className="block text-xs text-fg-muted">
													{metadata.city || t("activity.unknownCity")}, {metadata.country || t("activity.unknownCountry")}
												</span>
											</span>
											<span className="min-w-0 wrap-anywhere">
												<span className="block text-fg-secondary">{metadata.device ?? t("activity.unknownDevice")}</span>
												<span className="block text-xs text-fg-muted">
													{metadata.platform || t("activity.unknownPlatform")} · {metadata.ipAddress ?? t("activity.unknownIp")}
												</span>
											</span>
											<time dateTime={log.createdAt} className="text-xs tabular-nums text-fg-muted">
												{formatActivityDate(log.createdAt)}
											</time>
										</li>
									);
								})}
							</ul>
						</>
					)}
				</section>
			</Panel>
		</div>
	);
}
