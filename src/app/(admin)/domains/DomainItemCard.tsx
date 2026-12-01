import { useLanguage } from "@/components/language-provider";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ListRow } from "@/components/ui/list";
import { cn } from "@/lib/utils";
import DomainDnsDetails from "./DomainDnsDetails";
import DomainDnsSkeleton from "./DomainDnsSkeleton";
import { domainSummaryRecords, getDnsAuthStatusLabel } from "./utils";
import {
  Check,
  AlertTriangle,
  ChevronDown,
  Globe2,
  MoreVertical,
  RefreshCw,
  Star,
  Trash2,
} from "@/components/icons";
import type { DomainItemCardProps } from "./types";
import { defaultReceivingCopy } from "./platform-utils";
import { useProviderChecks } from "./use-provider-checks";

const menuItemClass = "flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-fg-secondary outline-none hover:bg-surface-muted focus:bg-surface-muted data-[disabled]:pointer-events-none data-[disabled]:opacity-50";

/** Badge colour for a provider status; neutral while it is unknown. */
function statusVariant(ready: boolean | null) {
  return ready === null ? "secondary" : ready ? "success" : "warning";
}

function StatusIcon({ ok, className }: { ok: boolean; className?: string }) {
  if (ok) return <Check className={cn(className, "text-success")} />;
  return <AlertTriangle className={cn(className, "text-warning")} />;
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
    ...provider.checks,
    ...(auth ? domainSummaryRecords(item, platform).map((record) => ({
      id: `dns-${record}`,
      label: record.toUpperCase(),
      title: `${record.toUpperCase()} · ${getDnsAuthStatusLabel(auth[record], t)}`,
      ok: auth[record] === "ok",
    })) : []),
  ];

  return (
    <ListRow className="relative flex-col items-stretch gap-3 py-4">
      <div className="flex items-start gap-3">
        <span className="relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface-muted text-fg-secondary">
          <Globe2 className="size-4" aria-hidden="true" />
          <img
            src={`https://${item.hostname}/favicon.ico`}
            alt=""
            className="absolute inset-0 h-full w-full object-contain p-1"
            onError={(event) => event.currentTarget.remove()}
          />
        </span>

        <div className="flex w-full min-w-0 flex-1 flex-col gap-2">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1 pe-10">
            <span className="min-w-0 wrap-anywhere text-sm font-semibold text-fg">
              {item.hostname}
            </span>
            {item.isPrimary && <Badge variant="outline" className="shrink-0 px-1.5 py-0">{t("domains.badge.primary")}</Badge>}
          </div>

          {item.pendingDeletion && (
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="warning">{t("domains.badge.pendingDelete")}</Badge>
              <span className="text-xs text-fg-muted">
                {item.pendingDeletion.started
                  ? t("domains.removalRunning")
                  : t("domains.removalDate", { date: new Date(item.pendingDeletion.deleteAfter).toLocaleDateString() })}
              </span>
              {(!item.pendingDeletion.started || item.pendingDeletion.error) && (
                <Button type="button" variant="outline" size="sm" disabled={removing} onClick={() => onKeep(item)}>
                  {t("domains.keepDomain")}
                </Button>
              )}
              {item.pendingDeletion.error && <p className="w-full text-xs text-danger">{item.pendingDeletion.error}</p>}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Badge
              variant={item.status === "active" ? "success" : "warning"}
              className="gap-1 border-line-subtle bg-transparent text-fg-secondary"
            >
              <StatusIcon ok={item.status === "active"} className="h-3 w-3" />
              {item.status === "active" ? t("dns.status.active") : item.status === "pending" ? t("dns.status.pending") : item.status}
            </Badge>
            {item.receivingProvider === "cloudflare" ? (
              <Badge
                variant={routingOk ? "success" : "warning"}
                className="gap-1 border-line-subtle bg-transparent text-fg-secondary"
              >
                <StatusIcon ok={routingOk} className="h-3 w-3" />
                {platform.runtime === "cloudflare" ? t("domains.badge.routing") : t("domains.badge.receivingVia", { provider: t(defaultReceivingCopy(platform).titleKey) })}
              </Badge>
            ) : item.receivingProvider === "none" ? (
              <Badge variant="secondary" className="gap-1 border-line-subtle bg-transparent text-fg-muted">
                {t("domains.badge.sendingOnly")}
              </Badge>
            ) : (
              <Badge variant={statusVariant(provider.receivingReady)} className="gap-1 border-line-subtle bg-transparent text-fg-secondary">
                {provider.receivingReady !== null && <StatusIcon ok={provider.receivingReady} className="h-3 w-3" />}
                {t("domains.badge.receivingVia", { provider: item.receivingProvider === "ses" ? "Amazon SES" : "Resend" })}
              </Badge>
            )}
            {item.sendingProvider === "resend" || item.sendingProvider === "ses" ? (
              <Badge variant={statusVariant(provider.sendingReady)} className="gap-1 border-line-subtle bg-transparent text-fg-secondary">
                {provider.sendingReady !== null && <StatusIcon ok={provider.sendingReady} className="h-3 w-3" />}
                {t("domains.badge.sendingVia", { provider: item.sendingProvider === "ses" ? "Amazon SES" : "Resend" })}
              </Badge>
            ) : item.sendingProvider === "none" ? (
              <Badge variant="secondary" className="gap-1 border-line-subtle bg-transparent text-fg-muted">
                {t("domains.badge.receivingOnly")}
              </Badge>
            ) : (
              <Badge
                variant={item.sendingEnabled ? "success" : "warning"}
                className="gap-1 border-line-subtle bg-transparent text-fg-secondary"
              >
                <StatusIcon ok={item.sendingEnabled} className="h-3 w-3" />
                {t("domains.badge.sending")}
              </Badge>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {rowChecks.map((check) => (
              <span key={check.id} className="inline-flex items-center gap-1.5 text-xs text-fg-muted" aria-label={check.title} title={check.title}>
                <StatusIcon ok={check.ok} className="size-3.5" />
                {check.label}
              </span>
            ))}
            <Button
              variant="ghost"
              type="button"
              size="sm"
              aria-expanded={expanded}
              aria-controls={expanded ? `domain-dns-${item.id}` : undefined}
              onClick={() => onToggleDns(item.id)}
              className="ms-auto min-h-9 gap-1 text-fg-secondary hover:bg-surface-muted"
            >
              {t(expanded ? "domains.hideDetails" : "domains.showDetails")}
              <ChevronDown className={cn("size-3.5", expanded && "rotate-180")} aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>

      {expanded && (
        <div id={`domain-dns-${item.id}`} className="min-w-0 border-t border-line-subtle pt-4">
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
          <div className="px-4 pb-4 pt-4 text-sm text-danger sm:px-5 sm:pb-5">
            {dnsError}
          </div>
        ) : dnsLoading ? (
          <DomainDnsSkeleton />
        ) : null}
        </div>
      )}

      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="absolute end-3 top-3 h-9 w-9 p-0"
            disabled={removing}
            aria-label={t("domains.actionsFor", { host: item.hostname })}
          >
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={6}
            className="z-50 min-w-40 rounded-lg border border-line bg-white p-1 text-sm shadow-lg"
          >
            <DropdownMenu.Item
              disabled={rechecking}
              onSelect={() => onRecheckDns(item.id)}
              className={menuItemClass}
            >
              <RefreshCw className={cn("h-4 w-4", rechecking && "motion-safe:animate-spin")} />
              {t("domains.recheckDns")}
            </DropdownMenu.Item>
            {canSetPrimary && !item.pendingDeletion && (
              <DropdownMenu.Item
                disabled={item.isPrimary || settingPrimary}
                onSelect={() => onSetPrimary(item)}
                className={menuItemClass}
              >
                <Star className="h-4 w-4" />
                {t("domains.setPrimary")}
              </DropdownMenu.Item>
            )}
            {!item.pendingDeletion && (
              <DropdownMenu.Item
                disabled={removing}
                onSelect={() => onRemove(item)}
                className="flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-danger outline-none hover:bg-red-50 focus:bg-red-50 data-[disabled]:pointer-events-none data-[disabled]:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
                {t("domains.removeDomain")}
              </DropdownMenu.Item>
            )}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </ListRow>
  );
}
