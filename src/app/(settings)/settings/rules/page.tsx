"use client";

import { useLanguage } from "@/components/language-provider";
import { SettingsHeading } from "@/components/settings/settings-heading";
import { InboxRules } from "@/components/settings/inbox-rules";
import { DomainRouting } from "@/components/settings/domain-routing/domain-routing";

export default function SettingsRulesPage() {
	const { t } = useLanguage();
	return (
		<div className="space-y-6">
			<SettingsHeading title={t("settings.nav.rules")} />
			<DomainRouting />
			<InboxRules />
		</div>
	);
}
