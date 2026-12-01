"use client";

import { Button, PageHeader, Panel } from "@/design-system";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useLanguage } from "@/components/language-provider";
import type { AiUsageResponse } from "./types";
import { fetchAiUsage, formatEstimatedUsd, formatTokenCount, formatUsageDate, formatUsageProvider } from "./utils";
import { UsageChart } from "./usage-chart";

export default function AiUsagePage() {
	const { t } = useLanguage();
	const [data, setData] = useState<AiUsageResponse | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [loadingPage, setLoadingPage] = useState(false);

	useEffect(() => {
		let active = true;
		void fetchAiUsage(1).then((result) => { if (active) setData(result); }).catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : t("aiUsage.loadFailed")); });
		return () => { active = false; };
	}, [t]);

	const totals = data?.totals;
	return <div className="space-y-6">
		<PageHeader
			title={t("aiUsage.title")}
			description={t("aiUsage.description")}
			actions={<Button asChild variant="outline"><Link href="/agent">{t("aiUsage.back")}</Link></Button>}
		/>
		{error && <p role="alert" className="text-sm text-danger">{error}</p>}
		<Panel asChild padding="none">
			<dl className="grid divide-y divide-line-subtle sm:grid-cols-3 sm:divide-x sm:divide-y-0">
				<div className="px-4 py-3">
					<dt className="text-sm text-fg-muted">{t("aiUsage.totalTokens")}</dt>
					<dd className="mt-1 text-xl font-semibold tabular-nums text-fg">{totals ? formatTokenCount(totals.totalTokens) : "—"}</dd>
				</div>
				<div className="px-4 py-3">
					<dt className="text-sm text-fg-muted">{t("aiUsage.totalRequests")}</dt>
					<dd className="mt-1 text-xl font-semibold tabular-nums text-fg">{totals ? formatTokenCount(totals.requests) : "—"}</dd>
				</div>
				<div className="px-4 py-3">
					<dt className="text-sm text-fg-muted">{t("aiUsage.spend")}</dt>
					<dd className="mt-1 text-xl font-semibold tabular-nums text-fg">{totals && totals.pricedRequests ? formatEstimatedUsd(totals.costUsdMicros) : "—"}</dd>
					{totals && totals.pricedRequests < totals.requests && (
						<dd className="mt-1 text-xs text-fg-muted">{t("aiUsage.noRate", { count: formatTokenCount(totals.requests - totals.pricedRequests) })}</dd>
					)}
				</div>
			</dl>
		</Panel>
		<UsageChart daily={data?.daily ?? []} timeZone={data?.timeZone} />
		<section role="region" tabIndex={0} aria-label={t("aiUsage.title")} data-admin-panel className="overflow-x-auto" aria-busy={loadingPage}><table className="w-full min-w-[850px] text-left text-sm"><thead className="border-b border-line-subtle bg-surface-subtle text-xs font-medium text-fg-muted"><tr><th scope="col" className="px-4 py-3">{t("aiUsage.col.dateTime")}</th><th scope="col" className="px-4 py-3">{t("aiUsage.col.model")}</th><th scope="col" className="px-4 py-3">{t("aiUsage.col.provider")}</th><th scope="col" className="px-4 py-3 text-right">{t("aiUsage.col.input")}</th><th scope="col" className="px-4 py-3 text-right">{t("aiUsage.col.output")}</th><th scope="col" className="px-4 py-3 text-right">{t("aiUsage.col.spending")}</th></tr></thead><tbody className="divide-y divide-neutral-100">{data?.rows.map((row) => <tr key={row.id}><td className="whitespace-nowrap px-4 py-3 text-fg-secondary">{formatUsageDate(row.createdAt)}</td><td className="max-w-56 break-all px-4 py-3">{row.model}</td><td className="px-4 py-3">{formatUsageProvider(row.provider)}</td><td className="px-4 py-3 text-right tabular-nums">{formatTokenCount(row.inputTokens)}</td><td className="px-4 py-3 text-right tabular-nums">{formatTokenCount(row.outputTokens)}</td><td className="px-4 py-3 text-right tabular-nums">{formatEstimatedUsd(row.costUsdMicros)}</td></tr>)}{data && data.rows.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-fg-muted">{t("aiUsage.none")}</td></tr>}{!data && !error && <tr><td colSpan={6} className="px-4 py-8 text-center text-fg-muted">{t("aiUsage.loading")}</td></tr>}</tbody></table></section>
		{data && <div className="flex flex-wrap items-center justify-end gap-2 text-sm text-fg-secondary"><span>{t("aiUsage.pageOf", { page: data.page, total: data.totalPages, size: data.pageSize })}</span><Button type="button" variant="outline" size="sm" disabled={loadingPage || data.page <= 1} onClick={() => { setLoadingPage(true); setError(null); void fetchAiUsage(data.page - 1).then(setData).catch((cause) => setError(cause instanceof Error ? cause.message : t("aiUsage.pageFailed"))).finally(() => setLoadingPage(false)); }}>{t("aiUsage.previous")}</Button><Button type="button" variant="outline" size="sm" disabled={loadingPage || data.page >= data.totalPages} onClick={() => { setLoadingPage(true); setError(null); void fetchAiUsage(data.page + 1).then(setData).catch((cause) => setError(cause instanceof Error ? cause.message : t("aiUsage.pageFailed"))).finally(() => setLoadingPage(false)); }}>{t("aiUsage.next")}</Button></div>}
		<p className="text-xs text-fg-muted">{t("aiUsage.note")}</p>
	</div>;
}
