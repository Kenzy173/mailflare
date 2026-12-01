"use client";

import { Button, Input, Label, PageHeader, Panel, PanelSection, Switch } from "@/design-system";
import { ChevronDown } from "@/components/icons";
import { useEffect, useState } from "react";
import { useLanguage } from "@/components/language-provider";
import { loadGeneralSettings, saveGeneralSettings } from "./utils";

export default function GeneralSettingsPage() {
	const { t } = useLanguage();
	const [maxMb, setMaxMb] = useState(25);
	const [ceilingMb, setCeilingMb] = useState(25);
	const [loaded, setLoaded] = useState(false);
	const [saving, setSaving] = useState(false);
	const [status, setStatus] = useState("");
	const [unlimited, setUnlimited] = useState(true);
	const [limitGb, setLimitGb] = useState(10);
	const [driveSaving, setDriveSaving] = useState(false);
	const [driveStatus, setDriveStatus] = useState("");
	const [davEnabled, setDavEnabled] = useState(false);
	const [davSaving, setDavSaving] = useState(false);
	const [davStatus, setDavStatus] = useState("");

	useEffect(() => {
		let active = true;
		void loadGeneralSettings().then((settings) => {
			if (active) { setMaxMb(settings.outboundAttachmentMaxMb); setCeilingMb(settings.outboundAttachmentCeilingMb); setUnlimited(settings.driveStorageLimitGb === null); if (settings.driveStorageLimitGb !== null) setLimitGb(settings.driveStorageLimitGb); setDavEnabled(settings.davEnabled); setLoaded(true); }
		}).catch((error) => { if (active) setStatus(error instanceof Error ? error.message : t("general.loadFailed")); });
		return () => { active = false; };
	}, [t]);

	async function save(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setSaving(true);
		setStatus("");
		try {
			const settings = await saveGeneralSettings({ outboundAttachmentMaxMb: maxMb });
			setMaxMb(settings.outboundAttachmentMaxMb);
			setStatus(t("general.saved"));
		} catch (error) {
			setStatus(error instanceof Error ? error.message : t("general.saveFailed"));
		} finally { setSaving(false); }
	}

	async function saveDrive(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setDriveSaving(true);
		setDriveStatus("");
		try {
			const settings = await saveGeneralSettings({ driveStorageLimitGb: unlimited ? null : limitGb });
			setUnlimited(settings.driveStorageLimitGb === null);
			if (settings.driveStorageLimitGb !== null) setLimitGb(settings.driveStorageLimitGb);
			setDriveStatus(t("general.driveSaved"));
		} catch (error) {
			setDriveStatus(error instanceof Error ? error.message : t("general.saveFailed"));
		} finally { setDriveSaving(false); }
	}

	async function saveDav(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setDavSaving(true);
		setDavStatus("");
		try {
			const settings = await saveGeneralSettings({ davEnabled });
			setDavEnabled(settings.davEnabled);
			setDavStatus(t("general.davSaved"));
		} catch (error) {
			setDavStatus(error instanceof Error ? error.message : t("general.saveFailed"));
		} finally { setDavSaving(false); }
	}

	return (
		<div data-admin-form className="space-y-6">
			<PageHeader title={t("general.title")} description={t("general.description")} />
			<Panel padding="none" className="divide-y divide-line-subtle p-4 sm:p-5">
				<PanelSection title={t("general.attachments")} className="[&_h3]:leading-snug">
					<form onSubmit={save} className="space-y-4">
						<div className="space-y-2">
							<Label htmlFor="attachment-limit">{t("general.maxAttachments")}</Label>
							<Input id="attachment-limit" type="number" min="1" max={ceilingMb} step="1" value={maxMb} onChange={(event) => setMaxMb(Number(event.target.value))} disabled={!loaded || saving} className="max-w-40" required />
							<p className="text-sm text-fg-muted">{t("general.appliesToMax", { max: ceilingMb })}</p>
						</div>
						<details className="group rounded-lg border border-line-subtle px-3">
							<summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-md text-sm font-medium text-fg-secondary focus-visible:outline-2 focus-visible:outline-focus [&::-webkit-details-marker]:hidden">
								{t("general.attachmentHelp")}
								<ChevronDown size={16} className="shrink-0 group-open:rotate-180" aria-hidden="true" />
							</summary>
							<div className="space-y-2 border-t border-line-subtle py-3 text-sm leading-relaxed text-fg-muted">
								<p>{t("general.cloudflareLimit")}</p>
								<p>{t("general.largeFiles")}</p>
								<p>{t("general.largeFilesOthers")}</p>
							</div>
						</details>
						{status && <p role="status" className="text-sm text-fg-secondary">{status}</p>}
						<Button type="submit" variant="outline" disabled={!loaded || saving || !Number.isInteger(maxMb) || maxMb < 1 || maxMb > ceilingMb}>
							{saving ? t("common.saving") : t("general.save")}
						</Button>
					</form>
				</PanelSection>
				<PanelSection title={t("general.drive")}>
					<form onSubmit={saveDrive} className="space-y-4">
						<div className="flex items-center gap-3">
							<Switch id="drive-unlimited" checked={unlimited} onCheckedChange={setUnlimited} disabled={!loaded || driveSaving} className="shrink-0" />
							<Label htmlFor="drive-unlimited">{t("general.driveUnlimited")}</Label>
						</div>
						{!unlimited && (
							<div className="space-y-2">
								<Label htmlFor="drive-limit">{t("general.driveLimit")}</Label>
								<Input id="drive-limit" type="number" min="0.01" max="1000000" step="any" value={limitGb} onChange={(event) => setLimitGb(Number(event.target.value))} disabled={!loaded || driveSaving} className="max-w-40" required />
							</div>
						)}
						<p className="text-sm text-fg-muted">{t("general.driveHint")}</p>
						{driveStatus && <p role="status" className="text-sm text-fg-secondary">{driveStatus}</p>}
						<Button type="submit" variant="outline" disabled={!loaded || driveSaving || (!unlimited && !(limitGb > 0))}>
							{driveSaving ? t("common.saving") : t("general.save")}
						</Button>
					</form>
				</PanelSection>
				<PanelSection title={t("general.dav")}>
					<form onSubmit={saveDav} className="space-y-4">
						<div className="flex items-center gap-3">
							<Switch id="dav-enabled" checked={davEnabled} onCheckedChange={setDavEnabled} disabled={!loaded || davSaving} className="shrink-0" />
							<Label htmlFor="dav-enabled" className="leading-snug">{t("general.davEnabled")}</Label>
						</div>
						<p className="text-sm text-fg-muted">{t("general.davHint")}</p>
						{davStatus && <p role="status" className="text-sm text-fg-secondary">{davStatus}</p>}
						<Button type="submit" variant="outline" disabled={!loaded || davSaving}>
							{davSaving ? t("common.saving") : t("general.save")}
						</Button>
					</form>
				</PanelSection>
			</Panel>
		</div>
	);
}
