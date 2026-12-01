"use client";

import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label, PageHeader } from "@/design-system";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { LockKeyhole, Upload } from "@/components/icons";
import { useLanguage } from "@/components/language-provider";
import { useBranding } from "@/components/branding-provider";
import { BRANDING_ICON_ACCEPT, saveBranding } from "./utils";

export default function BrandingPage() {
	const { t } = useLanguage();
	const branding = useBranding();
	const [appName, setAppName] = useState(branding.appName);
	const [icon, setIcon] = useState<File | null>(null);
	const [preview, setPreview] = useState<string | null>(null);
	const [status, setStatus] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);
	const inputRef = useRef<HTMLInputElement>(null);
	const previewRef = useRef<string | null>(null);
	const [syncedAppName, setSyncedAppName] = useState(branding.appName);

	// Reset the field whenever the saved name changes.
	if (syncedAppName !== branding.appName) {
		setSyncedAppName(branding.appName);
		setAppName(branding.appName);
	}

	// Free the preview's object URL when leaving the page.
	useEffect(() => () => {
		if (previewRef.current) URL.revokeObjectURL(previewRef.current);
	}, []);

	if (!branding.canCustomizeBranding) {
		return (
			<div data-admin-form className="space-y-6">
				<PageHeader title={t("branding.title")} description={t("branding.proOnly")} />
				<Card className="p-6">
					<CardHeader className="py-0">
						<CardTitle className="flex items-center gap-2"><LockKeyhole className="h-5 w-5" />{t("branding.licenseRequired")}</CardTitle>
						<CardDescription>{t("branding.originalNote")}</CardDescription>
					</CardHeader>
					<CardContent className="flex flex-col gap-3 pt-6 sm:flex-row">
						<Button asChild>
							<Link href="/licenses">{t("license.view")}</Link>
						</Button>
					</CardContent>
				</Card>
			</div>
		);
	}

	function pickIcon(file: File | null) {
		setIcon(file);
		setPreviewUrl(file ? URL.createObjectURL(file) : null);
	}

	function setPreviewUrl(url: string | null) {
		if (previewRef.current) URL.revokeObjectURL(previewRef.current);
		previewRef.current = url;
		setPreview(url);
	}

	async function submit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setSaving(true);
		setStatus(null);
		try {
			await saveBranding(appName.trim(), icon);
			await branding.refreshBranding();
			setIcon(null);
			// Drop the preview and the file input's value so the same file can be chosen again.
			setPreviewUrl(null);
			if (inputRef.current) inputRef.current.value = "";
			setStatus(t("branding.updated"));
		} catch (error) {
			setStatus(error instanceof Error ? error.message : t("branding.saveFailed"));
		} finally {
			setSaving(false);
		}
	}

	return (
		<div data-admin-form className="space-y-6">
			<PageHeader title={t("branding.title")} description={t("branding.description")} />
			<Card className="p-6">
				<CardHeader className="py-0">
					<CardTitle>{t("branding.identity")}</CardTitle>
					<CardDescription>{t("branding.faviconNote")}</CardDescription>
				</CardHeader>
				<CardContent className="pt-4">
					<form onSubmit={submit} className="space-y-6">
						<div className="space-y-2">
							<Label htmlFor="appName">{t("branding.appName")}</Label>
							<Input id="appName" value={appName} maxLength={60} onChange={(event) => setAppName(event.target.value)} required />
						</div>
						<div className="space-y-2">
							<Label>{t("branding.appIcon")}</Label>
							<Input ref={inputRef} type="file" accept={BRANDING_ICON_ACCEPT} className="hidden" onChange={(event) => pickIcon(event.target.files?.[0] ?? null)} />
							<div className="flex flex-wrap items-center gap-3 rounded-lg border border-line-subtle p-3">
								<img src={preview ?? branding.iconUrl} alt={t("branding.iconPreview")} className="size-12 shrink-0 rounded-md object-cover" />
								<div className="min-w-0 space-y-1">
									<Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
										<Upload size={14} aria-hidden="true" />{t("branding.chooseImage")}
									</Button>
									<p className="text-xs text-fg-muted">{t("branding.maxSize")}</p>
								</div>
							</div>
						</div>
						{status && <p role="status" className="text-sm text-fg-secondary">{status}</p>}
						<Button type="submit" disabled={saving || !appName.trim()}>{saving ? t("common.saving") : t("branding.save")}</Button>
					</form>
				</CardContent>
			</Card>
		</div>
	);
}
