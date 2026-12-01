"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useLanguage } from "@/components/language-provider";
import {
  Alert, Button, Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
  EmptyState, Input, Label, PageHeader, Panel, Select, Spinner, Switch, alertDialog, confirmDestructive,
} from "@/design-system";
import { CheckCircle2, Plus } from "@/components/icons";
import { authFetch } from "@/lib/auth/client";
import type { DnsAuthRecord, DnsStatusSummary, Domain, DomainDnsCache, DomainDnsView, DomainPreflight, ReceivingProvider, SendingProvider, LoginEmailOffer, SetPrimaryOffer, SetPrimaryPreview, DomainPlatform } from "./types";
import { canReceiveByDefault, canSendByDefault, defaultPlatform, defaultReceivingCopy, defaultReceivingHint, defaultSendingCopy, defaultSendingHint, sendsThroughCloudflare } from "./platform-utils";
import DomainItemCard from "./DomainItemCard";
import SetPrimaryDialog from "./SetPrimaryDialog";
import RemoveDomainDialog from "./RemoveDomainDialog";
import type { MailboxRemovalChoice } from "@/lib/domains/deletion-types";
import { SectionRowSkeleton } from "@/components/page-skeletons";
import { checkDomain } from "./utils";
import { confirmMxReplacement, createDomain, isMxConflictError, requestJson } from "./api";
import { StepUpDialog } from "@/components/settings/step-up-dialog";
import { useSecurityStatus } from "@/components/settings/security-status-store";

export default function DomainsPage() {
  const { t } = useLanguage();
  const qc = useQueryClient();
  const [hostname, setHostname] = useState("");
  const [domainCheck, setDomainCheck] = useState<DomainPreflight | null>(null);
  const [domainChecking, setDomainChecking] = useState(false);
  const [skipDns, setSkipDns] = useState(false);
  const [sendingProvider, setSendingProvider] = useState<SendingProvider>("cloudflare");
  const [receivingProvider, setReceivingProvider] = useState<ReceivingProvider>("cloudflare");
  const [domainCheckError, setDomainCheckError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [setupRecord, setSetupRecord] = useState<DnsAuthRecord | null>(null);
  const [setupMessage, setSetupMessage] = useState<string | null>(null);
  const [expandedDomainId, setExpandedDomainId] = useState<string | null>(null);
  const expandedIdRef = useRef<string | null>(null);
  const [dnsLoading, setDnsLoading] = useState(false);
  const [dnsError, setDnsError] = useState<string | null>(null);
  const [dnsViews, setDnsViews] = useState<DomainDnsCache>({});

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["domains"],
    queryFn: () => requestJson<{
      domains: Domain[];
      dns: Record<string, DnsStatusSummary>;
      canSetPrimary?: boolean;
      platform?: DomainPlatform;
    }>("/api/domains?includeDns=true", "GET"),
  });
  const platform = data?.platform ?? defaultPlatform;
  const managesDns = platform.managesDns;
  // The default choice is dropped where nothing can serve it.
  const sendingChoice = sendingProvider === "cloudflare" && !canSendByDefault(platform) ? "none" : sendingProvider;
  const receivingChoice = receivingProvider === "cloudflare" && !canReceiveByDefault(platform) ? "none" : receivingProvider;

  const create = useMutation({
    mutationFn: async () => {
      const normalized = hostname.toLowerCase().trim();
      let checkedDomain = domainCheck;
      if (skipDns) {
        checkedDomain = { hostname: normalized, zone: { id: "manual", name: normalized } };
      } else if (checkedDomain?.hostname !== normalized) {
        const result = await checkDomain(normalized);
        if (!result.ok || !result.domain) {
          throw new Error(result.error ?? t("onboarding.domainCheckFailed"));
        }
        checkedDomain = result.domain;
        setDomainCheck(result.domain);
      }
      if (!checkedDomain) throw new Error(t("onboarding.domainCheckFailed"));

      return createDomain({
        hostname: checkedDomain.hostname,
        enableRouting: true,
        skipDns,
        sendingProvider: sendingChoice,
        receivingProvider: receivingChoice,
      });
    },
    onSuccess: () => {
      setHostname("");
      setDomainCheck(null);
      setSkipDns(false);
      setSendingProvider("cloudflare");
      setReceivingProvider("cloudflare");
      setDomainCheckError(null);
      setCreateOpen(false);
      qc.invalidateQueries({ queryKey: ["domains"] });
    },
  });

  // Removing only schedules it; the dialog asks what happens to each mailbox first.
  const [removeTarget, setRemoveTarget] = useState<Domain | null>(null);
  // A policy or TLS reports still published for the domain make the server answer 409; an admin can then force the
  // removal by typing the host name.
  const remove = useMutation({
    mutationFn: async ({ domain, mailboxes }: { domain: Domain; mailboxes: Record<string, MailboxRemovalChoice> }) => {
      const send = (force: boolean) =>
        authFetch(`/api/domains/${domain.id}`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(force ? { mailboxes, force: true, confirm: domain.hostname } : { mailboxes }),
        });
      let res = await send(false);
      let json = (await res.json().catch(() => null)) as { error?: string; code?: string } | null;
      if (res.status === 409 && (json?.code === "MTA_STS_PUBLISHED" || json?.code === "TLS_RPT_ENABLED")) {
        const forced = await confirmDestructive({
          title: t("domains.forceRemove"),
          message: t("domains.forceScheduleConfirm", { reason: json.error ?? "", host: domain.hostname }),
          requireText: domain.hostname,
          confirmLabel: t("domains.forceRemove"),
        });
        if (!forced) return;
        res = await send(true);
        json = (await res.json().catch(() => null)) as typeof json;
      }
      if (!res.ok) throw new Error(json?.error ?? t("domains.removeFailed"));
    },
    onSuccess: () => {
      setRemoveTarget(null);
      qc.invalidateQueries({ queryKey: ["domains"] });
    },
    onError: (error) => void alertDialog(error.message),
  });

  const keep = useMutation({
    mutationFn: (domain: Domain) => requestJson(`/api/domains/${domain.id}/deletion`, "DELETE"),
    onSettled: () => qc.invalidateQueries({ queryKey: ["domains"] }),
    onError: (error) => void alertDialog(error.message),
  });

  // Bumped after an explicit recheck so the open provider setup loads again.
  const [recheckVersions, setRecheckVersions] = useState<Record<string, number>>({});
  const loadDns = async (id: string, recheck = false, providers = false) => {
    const res = await authFetch(`/api/domains/${id}/dns${recheck ? "?recheck=true" : ""}${providers ? "&providers=recheck" : ""}`);
    const json = (await res.json()) as {
      domain?: Domain;
      dns?: DomainDnsView;
      error?: string;
    };
    if (!res.ok || !json.domain || !json.dns) {
      throw new Error(json.error ?? t("domains.dnsLoadFailed"));
    }
    const loadedView = { domain: json.domain, dns: json.dns };
    setDnsViews((current) => ({ ...current, [id]: loadedView }));
    if (expandedIdRef.current === id) setSetupMessage(null);
  };

  const toggleDns = async (id: string) => {
    if (expandedDomainId === id) {
      expandedIdRef.current = null;
      setExpandedDomainId(null);
      setSetupMessage(null);
      setDnsLoading(false);
      setDnsError(null);
      return;
    }
    // Expand immediately and show a skeleton while the audit is fetched, rather
    // than leaving the card unchanged until the request resolves.
    expandedIdRef.current = id;
    setExpandedDomainId(id);
    setSetupMessage(null);
    setDnsError(null);
    if (dnsViews[id]) {
      setDnsLoading(false);
      return;
    }
    setDnsLoading(true);
    try {
      await loadDns(id);
    } catch (error) {
      if (expandedIdRef.current === id) {
        setDnsError(error instanceof Error ? error.message : t("domains.dnsLoadFailed"));
      }
    } finally {
      if (expandedIdRef.current === id) setDnsLoading(false);
    }
  };

  const [sendingBusy, setSendingBusy] = useState(false);
  const [sendingMessage, setSendingMessage] = useState<string | null>(null);

  const changeSendingProvider = async (provider: SendingProvider) => {
    if (!expandedDomainId) return;
    const id = expandedDomainId;
    setSendingBusy(true);
    setSendingMessage(null);
    try {
      const put = async (replaceMx: boolean) => {
        const res = await authFetch(`/api/domains/${id}/sending`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ provider, replaceMx }),
        });
        return { res, json: (await res.json()) as { warning?: string; error?: string; code?: string; records?: { content: string; priority: number }[] } };
      };
      let { res, json } = await put(false);
      // Cloudflare sending refuses while another service's MX records exist.
      if (await confirmMxReplacement(res, json)) ({ res, json } = await put(true));
      if (!res.ok) throw new Error(json.error ?? t("domains.sendingChangeFailed"));
      if (json.warning) setSendingMessage(json.warning);
      await loadDns(id, true);
      qc.invalidateQueries({ queryKey: ["domains"] });
    } catch (error) {
      setSendingMessage(error instanceof Error ? error.message : t("domains.sendingChangeFailed"));
    } finally {
      setSendingBusy(false);
    }
  };

  const [receivingBusy, setReceivingBusy] = useState(false);
  const [receivingMessage, setReceivingMessage] = useState<string | null>(null);

  const changeReceivingProvider = async (provider: ReceivingProvider) => {
    if (!expandedDomainId) return;
    const id = expandedDomainId;
    setReceivingBusy(true);
    setReceivingMessage(null);
    try {
      const res = await authFetch(`/api/domains/${id}/receiving`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? t("domains.receivingChangeFailed"));
      await loadDns(id, true);
      qc.invalidateQueries({ queryKey: ["domains"] });
    } catch (error) {
      setReceivingMessage(error instanceof Error ? error.message : t("domains.receivingChangeFailed"));
    } finally {
      setReceivingBusy(false);
    }
  };

  const refreshExpandedDns = async () => {
    if (!expandedDomainId) return;
    try {
      await loadDns(expandedDomainId, true);
    } catch (error) {
      setSetupMessage(error instanceof Error ? error.message : t("domains.dnsLoadFailed"));
    }
    qc.invalidateQueries({ queryKey: ["domains"] });
  };

  const recheck = useMutation({
    mutationFn: (id: string) => loadDns(id, true, true),
    onSuccess: (_, id) => {
      setRecheckVersions((current) => ({ ...current, [id]: (current[id] ?? 0) + 1 }));
      qc.invalidateQueries({ queryKey: ["domains"] });
      qc.invalidateQueries({ queryKey: ["receiving-status", id] });
      qc.invalidateQueries({ queryKey: ["sending-status", id] });
    },
    onError: (error) => void alertDialog(error.message),
  });

  const { status: securityStatus } = useSecurityStatus();
  // The login email offered after a primary domain change, waiting for the admin to prove it is them.
  const [loginChange, setLoginChange] = useState<LoginEmailOffer | null>(null);

  // Choosing a primary domain only opens the dialog; nothing changes until it is confirmed there.
  const [primaryOffer, setPrimaryOffer] = useState<SetPrimaryOffer | null>(null);
  const previewPrimary = useMutation({
    mutationFn: async (domain: Domain) => ({
      domain,
      ...(await requestJson<SetPrimaryPreview>(`/api/domains/${domain.id}/primary`, "GET")),
    }),
    onSuccess: setPrimaryOffer,
    onError: (error) => void alertDialog(error.message),
  });

  const makePrimary = useMutation({
    mutationFn: async ({ offer, changeEmail }: { offer: SetPrimaryOffer; changeEmail: boolean }) => {
      await requestJson(`/api/domains/${offer.domain.id}/primary`, "PUT");
      return changeEmail ? offer.loginEmail : null;
    },
    onSuccess: (emailChange) => {
      qc.invalidateQueries({ queryKey: ["domains"] });
      setPrimaryOffer(null);
      setLoginChange(emailChange);
    },
    onError: (error) => void alertDialog(error.message),
  });

  const changeLoginEmail = async (stepUpToken: string) => {
    if (!loginChange) return;
    // A 401 here means the proof was refused, not that the session ended.
    const res = await authFetch("/api/settings/login-email", {
      method: "PATCH",
      redirectOnUnauthorized: false,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: loginChange.next, stepUpToken }),
    }).catch(() => null);
    if (!res?.ok) {
      await alertDialog(t("domains.loginEmailFailed"));
      return;
    }
    // Reload so everything that shows the account's address picks up the new one.
    window.location.reload();
  };

  const setupDns = async (record: DnsAuthRecord) => {
    if (!expandedDomainId) return;
    const dnsView = dnsViews[expandedDomainId];
    if (!dnsView) return;
    setSetupRecord(record);
    setSetupMessage(null);
    try {
      const post = async (replaceMx: boolean) => {
        const res = await authFetch(`/api/domains/${dnsView.domain.id}/dns/setup`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ record, replaceMx }),
        });
        return {
          res,
          json: (await res.json()) as {
            domain?: Domain;
            dns?: DomainDnsView;
            error?: string;
            code?: string;
            records?: { content: string; priority: number }[];
          },
        };
      };
      let { res, json } = await post(false);
      if (await confirmMxReplacement(res, json)) ({ res, json } = await post(true));
      if (!res.ok) throw new Error(json.error ?? t("domains.dnsSetupFailed"));
      if (json.domain && json.dns) {
        const updatedView = { domain: json.domain, dns: json.dns };
        setDnsViews((current) => ({
          ...current,
          [dnsView.domain.id]: { ...updatedView, dns: { ...updatedView.dns, setup: current[dnsView.domain.id]?.dns.setup } },
        }));
      } else await loadDns(dnsView.domain.id, true);
      qc.invalidateQueries({ queryKey: ["domains"] });
    } catch (error) {
      setSetupMessage(error instanceof Error ? error.message : t("domains.dnsSetupFailed"));
    } finally {
      setSetupRecord(null);
    }
  };

  const inspectDomain = async () => {
    const normalized = hostname.toLowerCase().trim();
    if (!managesDns || skipDns || normalized.length < 3 || domainCheck?.hostname === normalized) return;

    setDomainChecking(true);
    setDomainCheckError(null);
    const result = await checkDomain(normalized);
    setDomainChecking(false);
    if (!result.ok || !result.domain) {
      setDomainCheck(null);
      setDomainCheckError(result.error ?? t("onboarding.domainCheckFailed"));
      return;
    }

    setDomainCheck(result.domain);
  };

  return (
    <div className="@container space-y-5 sm:space-y-6">
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <PageHeader
          title={t("domains.title")}
          className="items-center"
          actions={
            <DialogTrigger asChild>
              <Button className="motion-safe:active:scale-98">
                <Plus className="size-4" aria-hidden="true" />
                {t("domains.new")}
              </Button>
            </DialogTrigger>
          }
        />
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("domains.addTitle")}</DialogTitle>
            <DialogDescription>
              {managesDns ? t("domains.addDescription") : t("domains.addDescriptionServer")}
            </DialogDescription>
          </DialogHeader>
          <form
            className="min-w-0 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (hostname.trim() && !domainChecking && !create.isPending) create.mutate();
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="hostname">{t("domains.hostname")}</Label>
              <Input
                id="hostname"
                value={hostname}
                onChange={(event) => {
                  setHostname(event.target.value);
                  if (domainCheck?.hostname !== event.target.value.toLowerCase().trim()) setDomainCheck(null);
                }}
                onBlur={() => void inspectDomain()}
                placeholder="example.com"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
              />
            </div>
            <div className="flex items-start justify-between gap-3 border-y border-line-subtle py-3">
              <div className="min-w-0">
                <Label htmlFor="skip-dns">{t("setup.skipDns")}</Label>
                <p id="skip-dns-hint" className="mt-1 text-xs text-fg-muted">
                  {skipDns ? t("setup.skipDnsOn") : t("setup.skipDnsHint")}
                </p>
              </div>
              <Switch
                id="skip-dns"
                aria-describedby="skip-dns-hint"
                checked={skipDns}
                onCheckedChange={(checked) => {
                  setSkipDns(checked);
                  setDomainCheckError(null);
                }}
              />
            </div>
            {!skipDns && (
              <div className="grid min-w-0 gap-4 sm:grid-cols-2">
                <div className="grid min-w-0 content-start gap-2">
                  <Label htmlFor="receiving-provider">{t("domains.receiveWith")}</Label>
                  <Select
                    id="receiving-provider"
                    value={receivingChoice}
                    onChange={(event) => setReceivingProvider(event.target.value as ReceivingProvider)}
                    aria-describedby="receiving-provider-hint"
                    containerClassName="min-h-11 min-w-0 w-full"
                  >
                    {canReceiveByDefault(platform) && (
                      <option value="cloudflare">{platform.runtime === "cloudflare" ? t("domains.cloudflareRouting") : t(defaultReceivingCopy(platform).titleKey)}</option>
                    )}
                    <option value="resend">Resend</option>
                    <option value="ses">Amazon SES</option>
                    <option value="none">{t("domains.notSelected")}</option>
                  </Select>
                  <p id="receiving-provider-hint" className="text-xs text-fg-muted">
                    {receivingChoice === "cloudflare"
                      ? t(defaultReceivingHint(platform))
                      : receivingChoice === "none"
                        ? t("domains.receiveHintNone")
                        : t("domains.providerHintLater")}
                  </p>
                </div>
                <div className="grid min-w-0 content-start gap-2">
                  <Label htmlFor="sending-provider">{t("domains.sendWith")}</Label>
                  <Select
                    id="sending-provider"
                    value={sendingChoice}
                    onChange={(event) => setSendingProvider(event.target.value as SendingProvider)}
                    aria-describedby="sending-provider-hint"
                    containerClassName="min-h-11 min-w-0 w-full"
                  >
                    {canSendByDefault(platform) && (
                      <option value="cloudflare">{sendsThroughCloudflare(platform) ? t("domains.cloudflareSending") : t(defaultSendingCopy(platform).titleKey)}</option>
                    )}
                    <option value="resend">Resend</option>
                    <option value="ses">Amazon SES</option>
                    <option value="none">{t("domains.notSelected")}</option>
                  </Select>
                  <p id="sending-provider-hint" className="text-xs text-fg-muted">
                    {sendingChoice === "cloudflare"
                      ? t(defaultSendingHint(platform))
                      : sendingChoice === "none"
                        ? t("domains.sendHintNone")
                        : t("domains.providerHintLater")}
                  </p>
                </div>
              </div>
            )}
            {domainChecking && (
              <p role="status" className="flex items-center gap-2 text-xs text-fg-muted">
                <Spinner size="sm" aria-hidden="true" />
                {t("setup.checkingCloudflare")}
              </p>
            )}
            {managesDns && domainCheck && !skipDns && (
              <Alert tone="success" role="status" className="flex items-center gap-2 wrap-anywhere">
                <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                {t("setup.domainFound", { zone: domainCheck.zone.name })}
              </Alert>
            )}
            {domainCheckError && <Alert tone="danger" role="alert" className="wrap-anywhere">{domainCheckError}</Alert>}
            {create.isError && (
              <Alert tone="danger" role="alert" className="space-y-2 wrap-anywhere">
                <p>{create.error.message}</p>
                {managesDns && !isMxConflictError(create.error) && (
                  <>
                    <p className="font-medium">{t("domains.tokenPermissions")}</p>
                    <ul className="list-disc space-y-1 ps-5">
                      <li>{t("domains.tokenAccounts")}</li>
                      <li>{t("domains.tokenZones")}</li>
                    </ul>
                  </>
                )}
              </Alert>
            )}
            <div className="flex flex-wrap justify-end gap-2 border-t border-line-subtle pt-4">
              <DialogClose asChild><Button variant="outline" type="button" className="min-h-11">{t("common.cancel")}</Button></DialogClose>
              <Button type="submit" className="min-h-11" disabled={!hostname.trim() || domainChecking || create.isPending}>
                {create.isPending ? t("onboarding.adding") : t("domains.addTitle")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {isLoading && <div role="status" aria-label={t("common.loading")}><SectionRowSkeleton /></div>}
      {isError && (
        <Alert tone="danger" role="alert" className="flex flex-wrap items-center justify-between gap-2">
          <span>{t("domains.requestFailed")}</span>
          <Button variant="outline" size="sm" className="min-h-11" onClick={() => void refetch()}>{t("webhooks.retry")}</Button>
        </Alert>
      )}
      {data?.domains?.length === 0 && !isError && (
        <Panel padding="none"><EmptyState className="text-sm">{t("domains.none")}</EmptyState></Panel>
      )}
      {!!data?.domains?.length && (
        <Panel asChild padding="none" className="divide-y divide-line-subtle">
          <ul aria-label={t("domains.title")} role="list">
            {data.domains.map((d) => {
              const dns = data.dns?.[d.id];
              return (
                <DomainItemCard
                  key={d.id}
                  platform={platform}
                  dns={dns}
                  dnsDetails={dnsViews[d.id]?.dns}
                  onSendingProviderChange={changeSendingProvider}
                  sendingProviderBusy={sendingBusy}
                  sendingProviderMessage={expandedDomainId === d.id ? sendingMessage : null}
                  onReceivingProviderChange={changeReceivingProvider}
                  receivingProviderBusy={receivingBusy}
                  receivingProviderMessage={expandedDomainId === d.id ? receivingMessage : null}
                  onDnsChanged={refreshExpandedDns}
                  dnsLoading={expandedDomainId === d.id && dnsLoading}
                  dnsError={expandedDomainId === d.id ? dnsError : null}
                  expanded={expandedDomainId === d.id}
                  onToggleDns={toggleDns}
                  onRecheckDns={recheck.mutate}
                  onRecheckAll={(id) => recheck.mutateAsync(id)}
                  recheckVersion={recheckVersions[d.id] ?? 0}
                  rechecking={recheck.isPending && recheck.variables === d.id}
                  canSetPrimary={data.canSetPrimary}
                  onSetPrimary={previewPrimary.mutate}
                  settingPrimary={previewPrimary.isPending || makePrimary.isPending}
                  onSetup={setupDns}
                  setupRecord={setupRecord}
                  setupMessage={setupMessage}
                  item={d}
                  removing={remove.isPending || keep.isPending}
                  onRemove={setRemoveTarget}
                  onKeep={keep.mutate}
                />
              );
            })}
          </ul>
        </Panel>
      )}
      {removeTarget && (
        <RemoveDomainDialog
          key={removeTarget.id}
          domain={removeTarget}
          busy={remove.isPending}
          onClose={() => setRemoveTarget(null)}
          onConfirm={(mailboxes) => remove.mutate({ domain: removeTarget, mailboxes })}
        />
      )}
      <SetPrimaryDialog
        offer={primaryOffer}
        busy={makePrimary.isPending}
        onClose={() => setPrimaryOffer(null)}
        onConfirm={(changeEmail) => {
          if (primaryOffer) makePrimary.mutate({ offer: primaryOffer, changeEmail });
        }}
      />
      <StepUpDialog
        open={!!loginChange}
        hasPassword={securityStatus?.passwordSet ?? true}
        hasPasskey={(securityStatus?.passkeys.length ?? 0) > 0}
        requireSecondFactor={securityStatus?.requireSecondFactor ?? false}
        totpEnabled={securityStatus?.totpEnabled ?? false}
        action="account.login_email"
        onOpenChange={(open) => { if (!open) setLoginChange(null); }}
        onAuthorized={changeLoginEmail}
      />
    </div>
  );
}
