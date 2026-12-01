"use client";

import { SettingsHeading } from "@/components/settings/settings-heading";
import { Panel, PanelSection, SectionHeading } from "@/design-system";
import { useLanguage } from "@/components/language-provider";
import { PasswordSettings } from "@/components/settings/password-settings";
import { PasskeySettings } from "@/components/settings/passkey-settings";
import { TwoStepSettings } from "@/components/settings/two-step-settings";
import { DeviceSettings } from "@/components/settings/device-settings";

export default function SecuritySettingsPage() {
	const { t } = useLanguage();
	return (
		<div className="space-y-6">
			<SettingsHeading title={t("settingsPage.security.title")} description={t("settingsPage.security.description")} />
			<Panel padding="none" className="divide-y divide-line-subtle p-4 sm:p-5">
				<SectionHeading title={t("signIn.methodsTitle")} description={t("signIn.methodsDescription")} className="pb-4 [&_h2]:text-base" />
				<PanelSection title={t("signIn.passwordTitle")} className="py-4">
					<PasswordSettings />
				</PanelSection>
				<PanelSection id="passkeys" title={t("passkey.settingsTitle")} description={t("passkey.settingsDescription")} className="py-4">
					<PasskeySettings />
				</PanelSection>
			</Panel>
			<Panel padding="none" className="p-4 sm:p-5">
				<TwoStepSettings />
			</Panel>
			<Panel padding="none" className="space-y-4 p-4 sm:p-5">
				<SectionHeading title={t("settingsPage.security.devices")} description={t("settingsPage.security.devicesDescription")} className="[&_h2]:text-base" />
				<DeviceSettings />
			</Panel>
		</div>
	);
}
