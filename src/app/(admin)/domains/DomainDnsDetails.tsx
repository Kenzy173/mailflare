import { useState } from "react";
import { useLanguage } from "@/components/language-provider";
import { Alert, Button, SectionHeading } from "@/design-system";
import { dnsAuthDescriptions, domainSetupRecords, getDnsAuthStatusLabel } from "./utils";
import { ROW_GRID, StatusBadge, StatusRow } from "./status-row";
import DnsRecordTable from "./DnsRecordTable";
import { toDnsTableRecord } from "./dns-record-utils";
import { SetupSnapshotContext } from "./setup-snapshot-context";
import CloudflareReceivingConfig from "./CloudflareReceivingConfig";
import ReceivingSetupSection from "./ReceivingSetupSection";
import SendingSetupSection from "./SendingSetupSection";
import TrackingHostSection from "./TrackingHostSection";
import { defaultReceivingCopy, defaultSendingCopy, sendsThroughCloudflare } from "./platform-utils";
import type { DnsAuthRecord, DomainDnsDetailsProps } from "./types";

export default function DomainDnsDetails({
	domain,
	dns,
	onSetup,
	setupRecord,
	setupMessage,
	onSendingProviderChange,
	sendingProviderBusy,
	sendingProviderMessage,
	onReceivingProviderChange,
	receivingProviderBusy,
	receivingProviderMessage,
	onDnsChanged,
	platform,
	onRecheck,
	recheckVersion,
}: DomainDnsDetailsProps) {
	const { t } = useLanguage();
	const audit = dns.audit;
	const [rechecking, setRechecking] = useState(false);
	async function recheck() {
		setRechecking(true);
		// The page reports a failed recheck itself.
		try { await onRecheck(); } catch { /* reported */ } finally { setRechecking(false); }
	}
	const manual = domain.zoneId === "manual" && !domain.dnsSkipped;
	// Nothing can create records for these, so list them instead of offering a setup button.
	const byHand = domain.zoneId === "manual" && (!domain.dnsSkipped || !platform.managesDns);
	const setupRecords = domainSetupRecords(domain);
	const manualRecords = domain.zoneId === "manual"
		? dns.routing.missing
			.filter((record) => record.type === "MX" ? setupRecords.includes("mx") : !record.content?.startsWith("v=spf1") || setupRecords.includes("spf"))
			.flatMap(({ type, name, content, priority }) => type && name !== undefined ? [toDnsTableRecord({ type, name, content, priority })] : [])
		: [];
	const viaCloudflare = sendsThroughCloudflare(platform);
	const subdomain = dns.sendingSubdomain;
	const sendingOk = platform.mailer === "smtp" || (platform.mailer !== "none" && (subdomain ? dns.sendingEnabled : manual && domain.sendingEnabled));
	const sendingLabel = subdomain
		? t("domains.sendingFor", { name: subdomain.name, state: dns.sendingEnabled ? t("domains.enabled") : t("domains.disabled") })
		: manual
			? domain.sendingEnabled
				? t("domains.sendingConfigured")
				: t("domains.sendingNotConfigured")
			: t("domains.sendingNotSet");
	// A manual zone has no routing records to read, so the published MX decides.
	const byMx = domain.zoneId === "manual";
	const routingOk = byMx ? audit?.mx.status === "ok" : dns.routing.missing.length === 0 && (dns.routing.records.length > 0 || domain.routingEnabled);
	const routingLabel = byMx
		? t(audit?.mx.status === "ok" ? "dns.found" : audit?.mx.status === "missing" ? "dns.missing" : "dns.notVerified")
		: routingOk
			? t("domains.routingConfigured")
			: dns.routing.missing.length > 0
				? t("domains.recordsMissing", { count: dns.routing.missing.length })
				: t("domains.noRoutingRecords");

	const auditRow = (record: DnsAuthRecord) => {
		if (!audit) return null;
		const item = audit[record];
		const ok = item.status === "ok";
		return (
			<li key={record} className={`${ROW_GRID} bg-surface`}>
				<StatusBadge ok={ok} tone={item.status === "missing" ? "red" : "neutral"} />
				<span className="min-w-0">
					<span className="block font-medium text-fg">{t("domains.recordLabel", { label: item.label })}</span>
					<span className="block text-xs text-fg-muted">{t(dnsAuthDescriptions[record])}</span>
				</span>
				<div className="col-start-2 min-w-0 @2xl:col-start-auto">
					<span className="block text-xs font-medium capitalize text-fg-secondary">{getDnsAuthStatusLabel(item.status, t)}</span>
					{(ok || byHand) && (
						<span className="block wrap-anywhere font-mono text-xs text-fg-muted">
							{ok && item.found.length > 0 ? item.found.join(", ") : item.name}
						</span>
					)}
				</div>
				{!ok && !byHand && (
					<Button
						variant="outline"
						size="sm"
						className="col-start-2 min-h-11 justify-self-start @2xl:col-start-auto"
						disabled={setupRecord === record}
						title={t("domains.createRecord", { label: item.label })}
						onClick={() => onSetup?.(record)}
					>
						{setupRecord === record ? t("domains.settingUp") : t("domains.setup")}
					</Button>
				)}
			</li>
		);
	};

	// DKIM belongs to Cloudflare's sending subdomain, which only a managed zone has.
	const needsDkim = viaCloudflare && !byMx;
	const sendingCopy = defaultSendingCopy(platform);

	const cloudflareConfig = (
		<ul className="space-y-2">
			{viaCloudflare ? (
				<StatusRow ok={!!sendingOk} title={t("domains.emailSending")} hint={t("domains.emailSendingHint")}>{sendingLabel}</StatusRow>
			) : (
				<StatusRow ok={!!sendingOk} title={t(sendingCopy.titleKey)} hint={t(sendingCopy.descriptionKey)}>
					{t(platform.mailer === "smtp" ? "domains.sendingConfigured" : "domains.sendingNotConfigured")}
				</StatusRow>
			)}
			{needsDkim && auditRow("dkim")}
		</ul>
	);

	const receivingCopy = defaultReceivingCopy(platform);
	const ownReceiving = platform.runtime !== "cloudflare";
	const cloudflareReceiving = (
		<CloudflareReceivingConfig
			domainId={domain.id}
			title={ownReceiving ? t(receivingCopy.titleKey) : t("domains.emailRouting")}
			hint={ownReceiving ? t(receivingCopy.descriptionKey) : t("domains.emailRoutingHint")}
			routingOk={routingOk}
			routingLabel={routingLabel}
			manual={byHand}
			onChanged={onDnsChanged}
		/>
	);

	return (
		<SetupSnapshotContext.Provider value={dns.setup}>
		<div className="min-w-0 space-y-5">
			{audit && (
				<section>
					<div className="flex flex-wrap items-start justify-between gap-3">
						<SectionHeading level={3} title={t("domains.setupTitle")} className="self-center" />
						<Button variant="outline" size="sm" className="min-h-11" disabled={rechecking} onClick={() => void recheck()}>
							{rechecking ? t("domains.checking") : t("domains.recheckDns")}
						</Button>
					</div>
					<ul className="mt-3 divide-y divide-line-subtle overflow-hidden rounded-lg border border-line-subtle">
						{setupRecords.map(auditRow)}
					</ul>
					{byHand && (
						<p className="mt-3 text-xs text-fg-muted">
							{t("domains.manualDnsNote")}
						</p>
					)}
					{manualRecords.length > 0 && (
						<DnsRecordTable className="mt-3" hostname={domain.hostname} records={manualRecords} />
					)}
					{setupMessage && <Alert tone="danger" role="alert" className="mt-3 wrap-anywhere">{setupMessage}</Alert>}
				</section>
			)}
			<ReceivingSetupSection
				key={`receiving-${recheckVersion}`}
				domain={domain}
				platform={platform}
				onChange={onReceivingProviderChange}
				busy={receivingProviderBusy}
				message={receivingProviderMessage}
				cloudflareConfig={cloudflareReceiving}
				cloudflareOk={routingOk}
			/>
			<SendingSetupSection
				key={`sending-${recheckVersion}`}
				domain={domain}
				platform={platform}
				onChange={onSendingProviderChange}
				busy={sendingProviderBusy}
				message={sendingProviderMessage}
				cloudflareConfig={cloudflareConfig}
				cloudflareOk={!!sendingOk && (!needsDkim || audit?.dkim.status === "ok")}
			/>
			{domain.sendingProvider !== "none" && <TrackingHostSection domain={domain} runtime={platform.runtime} />}
		</div>
		</SetupSnapshotContext.Provider>
	);
}
