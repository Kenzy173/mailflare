import { Panel, SectionHeading } from "@/design-system";
import { useLanguage } from "@/components/language-provider";
import type { UsageChartProps } from "./types";
import { fillDailyUsage, formatDailyLabel, formatTokenCount } from "./utils";
import { getUserTimeZone } from "@/lib/time/utils";

export function UsageChart({ daily, timeZone = getUserTimeZone() }: UsageChartProps) {
	const { t } = useLanguage();
	const days = daily.length ? daily : fillDailyUsage([], timeZone);
	const maxTokens = Math.max(0, ...days.map((day) => day.inputTokens + day.outputTokens));

	return <Panel asChild padding="none" className="p-4 sm:p-5">
		<section>
			<div className="flex flex-wrap items-start justify-between gap-3">
				<SectionHeading title={t("aiUsage.byDay")} description={t("aiUsage.chartHint", { zone: timeZone })} className="[&_h2]:text-base" />
				{maxTokens > 0 && (
					<div className="flex flex-wrap items-center gap-3 text-xs text-fg-muted">
						<span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-primary" aria-hidden="true" />{t("aiUsage.legendInput")}</span>
						<span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-accent-selected" aria-hidden="true" />{t("aiUsage.legendOutput")}</span>
					</div>
				)}
			</div>
			{maxTokens === 0 ? (
				<p className="mt-4 border-t border-line-subtle pt-3 text-sm text-fg-muted">{t("aiUsage.chartEmpty")}</p>
			) : (
				<div className="mt-5 flex gap-3" role="img" aria-label={t("aiUsage.chartLabel")}>
					<div className="flex h-48 flex-col justify-between pb-5 text-right text-[10px] text-fg-muted"><span>{formatTokenCount(maxTokens)}</span><span>0</span></div>
					<div className="flex min-w-0 flex-1 items-end gap-1 border-b border-line-subtle">
						{days.map((day, index) => {
							const total = day.inputTokens + day.outputTokens;
							return <div key={day.date} className="flex h-48 min-w-0 flex-1 flex-col items-center" title={t("aiUsage.barTitle", { day: formatDailyLabel(day.date), tokens: formatTokenCount(total), requests: formatTokenCount(day.requests) })}>
								<div className="flex h-[172px] w-full items-end justify-center"><div className="relative w-full max-w-5 rounded-t-sm" style={{ height: `${total ? Math.max(2, total / maxTokens * 100) : 0}%` }}><div className="absolute inset-x-0 bottom-0 bg-primary" style={{ height: `${total ? day.inputTokens / total * 100 : 0}%` }} /><div className="absolute inset-x-0 top-0 bg-accent-selected" style={{ height: `${total ? day.outputTokens / total * 100 : 0}%` }} /></div></div>
								<span className={`h-5 whitespace-nowrap pt-1 text-[9px] text-fg-muted ${index > 0 && index !== days.length - 1 ? "max-sm:invisible" : ""}`}>{index % 5 === 0 || index === days.length - 1 ? formatDailyLabel(day.date) : ""}</span>
							</div>;
						})}
					</div>
				</div>
			)}
		</section>
	</Panel>;
}
