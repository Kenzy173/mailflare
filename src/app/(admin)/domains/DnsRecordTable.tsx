import toast from "react-hot-toast";
import { AlertTriangle, Check, Clock1, Copy } from "@/components/icons";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/design-system";
import { cn } from "@/lib/utils";
import { isRootName, sortDnsRecords } from "./dns-record-utils";
import type { DnsTableRecord } from "./types";

function RecordStatus({ status }: { status: string }) {
	const label = status.replace(/_/g, " ");
	const Icon = status === "verified" ? Check : status === "pending" ? Clock1 : AlertTriangle;
	return (
		<span className="inline-flex items-center gap-1 text-xs capitalize text-fg-secondary">
			<Icon className={cn("size-4 shrink-0", status === "verified" ? "text-success" : "text-warning")} aria-hidden="true" />
			{label}
		</span>
	);
}

export default function DnsRecordTable({ records, hostname, className }: { records: DnsTableRecord[]; hostname: string; className?: string }) {
	const { t } = useLanguage();

	async function copy(value: string) {
		try {
			await navigator.clipboard.writeText(value);
			toast.success(t("common.copied"), { id: "dns-record-copied" });
		} catch {
			toast.error(t("source.couldNotCopy"), { id: "dns-record-copied" });
		}
	}

	if (!records.length) return null;
	return (
		<ul className={cn("min-w-0 divide-y divide-line-subtle rounded-lg border border-line-subtle bg-surface", className)}>
			{sortDnsRecords(records, hostname).map((record) => {
				const name = isRootName(record.name, hostname) ? "@" : record.name;
				return (
					<li key={`${record.type}-${record.name}-${record.value}`} className="min-w-0 px-3 py-2 sm:px-4">
						<div className="flex min-w-0 flex-wrap items-center gap-x-3">
							<span className="text-xs font-semibold text-fg">{record.type}</span>
							<Button
								type="button"
								variant="ghost"
								size="icon"
								className="min-h-11 min-w-0 max-w-full justify-start gap-1.5 px-1.5 text-start text-xs font-normal text-fg-secondary"
								title={t("common.copy")}
								onClick={() => void copy(name)}
							>
								<code className="min-w-0 wrap-anywhere whitespace-normal">{name}</code>
								<Copy className="size-3.5 shrink-0 text-fg-muted" aria-hidden="true" />
								<span className="sr-only">{t("common.copy")} {t("common.name")}</span>
							</Button>
							{record.priority != null && (
								<Button
									type="button"
									variant="ghost"
									size="sm"
									className="min-h-11 px-1.5 text-fg-secondary"
									title={t("common.copy")}
									onClick={() => void copy(String(record.priority))}
								>
									{t("routing.priority")} {record.priority}
									<Copy className="size-3.5 shrink-0 text-fg-muted" aria-hidden="true" />
								</Button>
							)}
							{record.status && <RecordStatus status={record.status} />}
						</div>
						<Button
							type="button"
							variant="ghost"
							size="icon"
							className="min-h-11 w-full min-w-0 items-center justify-between gap-2.5 rounded-md bg-surface-subtle px-2.5 py-2 text-start text-xs font-normal text-fg-body hover:bg-surface-muted"
							title={t("common.copy")}
							onClick={() => void copy(record.value)}
						>
							<code className="min-w-0 wrap-anywhere whitespace-normal">{record.value}</code>
							<Copy className="size-4 shrink-0 text-fg-muted" aria-hidden="true" />
							<span className="sr-only">{t("common.copy")}</span>
						</Button>
					</li>
				);
			})}
		</ul>
	);
}
