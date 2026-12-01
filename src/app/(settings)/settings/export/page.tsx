"use client";

import { SettingsHeading } from "@/components/settings/settings-heading";
import { useState } from "react";
import { Download } from "@/components/icons";
import { useLanguage } from "@/components/language-provider";
import { useSelectedMailbox } from "@/components/mailbox-provider";
import { Button, Panel } from "@/design-system";
import type { ExportState } from "./types";
import { exportMailbox } from "./utils";

export default function SettingsExportPage() {
	const { t } = useLanguage();
	const { selectedMailbox } = useSelectedMailbox();
	const [exportState, setExportState] = useState<ExportState>({ error: null, loading: false });

	async function onExport() {
		if (!selectedMailbox?.id) return;
		setExportState({ error: null, loading: true });
		try {
			await exportMailbox(selectedMailbox.id, `${selectedMailbox.localPart}.mbox`);
		} catch (error) {
			setExportState({ error: error instanceof Error ? error.message : t("export.failed"), loading: false });
			return;
		}
		setExportState({ error: null, loading: false });
	}

	return (
		<div className="space-y-6">
			<SettingsHeading title={t("export.title")} description={t("export.description")} />
			<Panel padding="none" className="space-y-3 p-4 sm:p-5">
				{selectedMailbox && (
					<dl>
						<dt className="text-sm font-medium text-fg">{t("settings.nav.mailbox")}</dt>
						<dd className="mt-1 wrap-anywhere text-sm text-fg-muted">{selectedMailbox.localPart}@{selectedMailbox.hostname}</dd>
					</dl>
				)}
				<Button type="button" variant="outline" disabled={!selectedMailbox || exportState.loading} onClick={onExport}>
					<Download size={16} aria-hidden="true" />
					{exportState.loading ? t("export.preparing") : t("export.download")}
				</Button>
				{exportState.error && <p role="alert" className="text-sm text-danger">{exportState.error}</p>}
			</Panel>
		</div>
	);
}
