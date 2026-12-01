import { useLanguage } from "@/components/language-provider";
import {
  Alert,
  Badge,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/design-system";
import { cn } from "@/lib/utils";
import DomainDnsDetails from "./DomainDnsDetails";
import DomainDnsSkeleton from "./DomainDnsSkeleton";
import { domainSummaryRecords, getDnsAuthStatusLabel } from "./utils";
import {
  Check,
  AlertTriangle,
  ChevronDown,
  Globe2,
  MoreHorizontal,
  RefreshCw,
  Star,
  Trash2,
} from "@/components/icons";
import type { DomainItemCardProps } from "./types";
import { defaultReceivingCopy, defaultSendingCopy } from "./platform-utils";
import { useProviderChecks } from "./use-provider-checks";

function StatusIcon({ ok }: { ok: boolean }) {
  return ok
    ? <Check className="size-4 shrink-0 text-success" aria-hidden="true" />
    : <AlertTriangle className="size-4 shrink-0 text-warning" aria-hidden="true" />;
}

function MailService({ title, name, status, ready }: {
  title: string;
  name: string;
  status?: string;
  ready: boolean | null;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-fg-muted">{title}</dt>
      <dd className="mt-0.5 flex items-start gap-1.5 text-sm font-medium text-fg-body">
        {ready !== null && <span className="mt-0.5"><StatusIcon ok={ready} /></span>}
        <span className="min-w-0 wrap-anywhere">{name}</span>
        {status && <span className="sr-only">{status}</span>}
      </dd>
    </div>
  );
}

export default function DomainItemCard({
  item,
  dns,
  dnsDetails,
  platform,
  onSendingProviderChange,
  sendingProviderBusy,
  sendingProviderMessage,
  onReceivingProviderChange,
  receivingProviderBusy,
  receivingProviderMessage,
  onDnsChanged,
  dnsLoading = false,
  dnsError,
  expanded = false,
  removing,
  onRemove,
  onKeep,
  onToggleDns,
  onRecheckDns,
  onRecheckAll,
  recheckVersion,
  rechecking = false,
  canSetPrimary = false,
  onSetPrimary,
  settingPrimary = false,
  onSetup,
  setupRecord,
  setupMessage,
}: DomainItemCardProps) {
  const { t } = useLanguage();
  const auth = dns?.auth;
  const provider = useProviderChecks(item);
  // Off Workers, or on a manual zone, only the published MX says whether mail can arrive.
  const byMx = platform.runtime !== "cloudflare" || item.zoneId === "manual";
  const routingOk = byMx ? auth?.mx === "ok" : item.routingEnabled;
  const rowChecks = [
    ...provider.checks.map((check) => ({
      ...check,
      title: `${check.title} · ${t(check.ok ? "domains.setUp" : "domains.needsSetup")}`,
    })),
    ...(auth ? domainSummaryRecords(item, platform).map((record) => ({
      id: `dns-${record}`,
      label: record.toUpperCase(),
      title: `${record.toUpperCase()} · ${getDnsAuthStatusLabel(auth[record], t)}`,
      ok: auth[record] === "ok",
    })) : []),
  ];

  const receiving = item.receivingProvider === "cloudflare"
    ? { name: t(defaultReceivingCopy(platform).titleKey), ready: routingOk }
    : item.receivingProvider === "none"
      ? { name: t("domains.notSelected"), ready: null }
      : { name: item.receivingProvider === "ses" ? "Amazon SES" : "Resend", ready: provider.receivingReady };
  const sending = item.sendingProvider === "cloudflare"
    ? { name: t(defaultSendingCopy(platform).titleKey), ready: item.sendingEnabled }
    : item.sendingProvider === "none"
      ? { name: t("domains.notSelected"), ready: null }
      : { name: item.sendingProvider === "ses" ? "Amazon SES" : "Resend", ready: provider.sendingReady };
  const detailsId = `domain-dns-${item.id}`;
  const headingId = `domain-name-${item.id}`;
  const active = item.status === "active";
  const status = (ready: boolean | null) => ready === null ? undefined : t(ready ? "domains.setUp" : "domains.needsSetup");

  return (
    <li aria-labelledby={headingId} className="min-w-0">
      <div className="px-4 py-4 md:px-5">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-3 @2xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] @2xl:items-center @2xl:gap-x-5">
          <div className="flex min-w-0 items-start gap-3">
            <span className="relative mt-0.5 flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line-subtle bg-surface-subtle text-fg-muted">
              <Globe2 className="size-4" aria-hidden="true" />
              <img
                src={`https://${item.hostname}/favicon.ico`}
                alt=""
                className="absolute inset-0 size-full object-contain p-1 opacity-0"
                onLoad={(event) => event.currentTarget.classList.remove("opacity-0")}
                onError={(event) => event.currentTarget.classList.add("opacity-0")}
              />
            </span>
            <div className="min-w-0">
              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                <h2 id={headingId} className="min-w-0 wrap-anywhere text-sm font-semibold text-fg">{item.hostname}</h2>
                {item.isPrimary && <Badge variant="outline" className="border-line bg-surface px-1.5 py-0 text-xs font-medium text-fg-secondary normal-case">{t("domains.badge.primary")}</Badge>}
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-fg-muted">
                <span className={cn("size-1.5 rounded-full", active ? "bg-success" : "bg-warning")} aria-hidden="true" />
                <span className="capitalize">{active ? t("dns.status.active") : item.status === "pending" ? t("dns.status.pending") : item.status}</span>
              </p>
            </div>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="col-start-2 row-start-1 size-11 text-fg-muted @2xl:col-start-3"
                disabled={removing}
                aria-label={t("domains.actionsFor", { host: item.hostname })}
              >
                <MoreHorizontal className="size-5" aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem
                icon={<RefreshCw className={cn("size-4", rechecking && "motion-safe:animate-spin")} />}
                disabled={rechecking}
                onSelect={() => onRecheckDns(item.id)}
              >
                {t("domains.recheckDns")}
              </DropdownMenuItem>
              {canSetPrimary && !item.pendingDeletion && (
                <DropdownMenuItem icon={<Star className="size-4" />} disabled={item.isPrimary || settingPrimary} onSelect={() => onSetPrimary(item)}>
                  {t("domains.setPrimary")}
                </DropdownMenuItem>
              )}
              {!item.pendingDeletion && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem icon={<Trash2 className="size-4" />} destructive disabled={removing} onSelect={() => onRemove(item)}>
                    {t("domains.removeDomain")}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          <dl className="col-span-full grid min-w-0 grid-cols-2 gap-3 @2xl:col-span-1 @2xl:col-start-2 @2xl:row-start-1 @2xl:gap-4">
            <MailService title={t("domains.receivingEmail")} name={receiving.name} ready={receiving.ready} status={status(receiving.ready)} />
            <MailService title={t("domains.sendingEmail")} name={sending.name} ready={sending.ready} status={status(sending.ready)} />
          </dl>
        </div>

        {item.pendingDeletion && (
          <Alert tone="warning" className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
            <p className="min-w-0 flex-1 wrap-anywhere">
              <span className="block font-medium">{t("domains.badge.pendingDelete")}</span>
              <span className="block text-xs">
                {item.pendingDeletion.started
                  ? t("domains.removalRunning")
                  : t("domains.removalDate", { date: new Date(item.pendingDeletion.deleteAfter).toLocaleDateString() })}
              </span>
            </p>
            {(!item.pendingDeletion.started || item.pendingDeletion.error) && (
              <Button type="button" variant="outline" size="sm" className="min-h-11" disabled={removing} onClick={() => onKeep(item)}>
                {t("domains.keepDomain")}
              </Button>
            )}
            {item.pendingDeletion.error && <p className="w-full wrap-anywhere text-xs text-danger">{item.pendingDeletion.error}</p>}
          </Alert>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line-subtle pt-2">
          {rowChecks.length > 0 && (
            <ul className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2">
              {rowChecks.map((check) => (
                <li key={check.id} className="inline-flex min-w-0 items-center gap-1 text-xs text-fg-secondary" title={check.title}>
                  <StatusIcon ok={check.ok} />
                  <span className="wrap-anywhere" aria-hidden="true">{check.label}</span>
                  <span className="sr-only">{check.title}</span>
                </li>
              ))}
            </ul>
          )}
          <Button
            variant="ghost"
            type="button"
            size="sm"
            aria-expanded={expanded}
            aria-controls={expanded ? detailsId : undefined}
            onClick={() => onToggleDns(item.id)}
            className="ms-auto min-h-11 max-w-full shrink-0 gap-1.5 whitespace-normal text-fg-secondary"
          >
            {t(expanded ? "domains.hideDetails" : "domains.showDetails")}
            <ChevronDown className={cn("size-4 shrink-0", expanded && "rotate-180")} aria-hidden="true" />
          </Button>
        </div>
      </div>

      {expanded && (
        <div id={detailsId} role="region" aria-labelledby={headingId} className="min-w-0 border-t border-line bg-surface-subtle px-4 py-5 md:px-5">
          {dnsDetails ? (
            <DomainDnsDetails
              domain={item}
              dns={dnsDetails}
              platform={platform}
              onRecheck={() => onRecheckAll(item.id)}
              recheckVersion={recheckVersion}
              onSendingProviderChange={onSendingProviderChange}
              sendingProviderBusy={sendingProviderBusy}
              sendingProviderMessage={sendingProviderMessage}
              onReceivingProviderChange={onReceivingProviderChange}
              receivingProviderBusy={receivingProviderBusy}
              receivingProviderMessage={receivingProviderMessage}
              onDnsChanged={onDnsChanged}
              onSetup={onSetup}
              setupRecord={setupRecord}
              setupMessage={setupMessage}
            />
          ) : dnsError ? (
            <Alert tone="danger" role="alert" className="wrap-anywhere">{dnsError}</Alert>
          ) : dnsLoading ? (
            <div role="status" aria-label={t("common.loading")}><DomainDnsSkeleton /></div>
          ) : null}
        </div>
      )}
    </li>
  );
}
