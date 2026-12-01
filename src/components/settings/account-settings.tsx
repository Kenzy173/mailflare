"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/components/language-provider";
import { Panel, PanelSection, SectionHeading } from "@/design-system";
import { LanguageSelector } from "@/components/language-selector";
import { MailboxSignatureForm } from "./mailbox-signature-form";
import { ProfileForm } from "./profile-form";
import { SettingsHeading } from "./settings-heading";
import { TimeZoneForm } from "./time-zone-form";
import type { AccountSettingsResponse } from "./types";
import { loadAccountSettings } from "./utils";

export function AccountSettings() {
	const { t } = useLanguage();
	const [user, setUser] = useState<AccountSettingsResponse["user"]>();
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let cancelled = false;

		loadAccountSettings()
			.then((nextUser) => {
				if (!cancelled) setUser(nextUser);
			})
			.catch((err) => {
				if (!cancelled) setError(err instanceof Error ? err.message : t("settings.account.loadFailed"));
			});

		return () => {
			cancelled = true;
		};
	}, [t]);

	return (
		<div className="space-y-6">
			<SettingsHeading title={t("settings.nav.account")} description={t("settings.account.detailsDescription")} />
			{error && <p role="alert" className="text-sm text-danger">{error}</p>}
			<section className="space-y-3" aria-label={t("settings.account.detailsTitle")}>
				<SectionHeading title={t("settings.account.detailsTitle")} className="[&_h2]:text-base" />
				<Panel padding="none" className="divide-y divide-line-subtle px-4 sm:px-5">
					<ProfileForm initialResetEmail={user ? user.resetEmail ?? "" : undefined} />
					<PanelSection title={t("settings.account.signatureTitle")} description={t("settings.account.signatureDescription")} className="py-4 last:pb-4">
						<MailboxSignatureForm />
					</PanelSection>
				</Panel>
			</section>

			<section className="space-y-3" aria-label={t("settings.account.generalTitle")}>
				<SectionHeading title={t("settings.account.generalTitle")} description={t("settings.account.generalDescription")} className="[&_h2]:text-base" />
				<Panel padding="none" className="divide-y divide-line-subtle px-4 sm:px-5">
					<PanelSection title={t("language.label")} className="py-4 first:pt-4">
						<div className="max-w-xs [&>div]:px-0 [&_label]:sr-only"><LanguageSelector /></div>
					</PanelSection>
					<TimeZoneForm userId={user?.id} initialTimeZone={user?.timeZone} />
				</Panel>
			</section>
		</div>
	);
}
