"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";
import { useLanguage } from "@/components/language-provider";
import { useShortcuts } from "@/components/shortcuts";
import { Switch } from "@/components/ui/switch";

export function InboxShortcutsSettings() {
	const { t } = useLanguage();
	const {
		shortcutsEnabled,
		shortcutsPreferenceLoading,
		shortcutsPreferenceError,
		setShortcutsEnabled,
	} = useShortcuts();
	const [saving, setSaving] = useState(false);
	const [saveError, setSaveError] = useState<string | null>(null);

	return (
		<div>
			<label className="flex flex-wrap items-start gap-3 rounded-lg bg-surface-subtle p-3">
				<span className="min-w-0 flex-1 basis-32 wrap-anywhere">
					<span className="block text-sm font-medium text-fg">{t("settings.shortcuts.title")}</span>
					<span className="mt-1 block text-sm text-fg-muted">
						{t("settings.shortcuts.description")}
					</span>
				</span>
				{shortcutsPreferenceLoading ? <Skeleton className="h-6 w-11 rounded-full" /> : <Switch
					checked={shortcutsEnabled}
					disabled={shortcutsPreferenceLoading || saving}
					onCheckedChange={(enabled) => {
						setSaving(true);
						setSaveError(null);
						void setShortcutsEnabled(enabled)
							.catch((error) => setSaveError(error instanceof Error ? error.message : t("settings.shortcuts.failed")))
							.finally(() => setSaving(false));
					}}
					aria-label={t("settings.shortcuts.enable")}
				/>}
			</label>
			{(saveError || shortcutsPreferenceError) && (
				<p role="alert" className="mt-2 px-4 text-sm text-red-600">{saveError || shortcutsPreferenceError}</p>
			)}
		</div>
	);
}
