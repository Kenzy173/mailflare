"use client";

import { SettingsHeading } from "@/components/settings/settings-heading";
import { Panel } from "@/design-system";
import { useLanguage } from "@/components/language-provider";
import { AppPasswordsSettings } from "@/components/settings/app-passwords-settings";

export default function EmailAppsSettingsPage() {
	const { t } = useLanguage();
	return (
		<div className="space-y-6">
			<SettingsHeading title={t("settingsPage.appPasswords.title")} description={t("settingsPage.appPasswords.description")} />
			<Panel padding="none" className="p-4 sm:p-5">
				<AppPasswordsSettings />
			</Panel>
		</div>
	);
}
