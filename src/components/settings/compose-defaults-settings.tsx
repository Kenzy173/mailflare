"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useEffect, useState } from "react";
import { loadComposePreferences, updateComposePreferences } from "@/components/compose/compose-preferences-utils";
import { useLanguage } from "@/components/language-provider";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { DEFAULT_UNDO_SEND_SECONDS, UNDO_SEND_OPTIONS, parseUndoSendSeconds } from "@/lib/compose/compose-utils";
import type { ComposePreferences } from "@/lib/compose/types";

/** Account-wide composer defaults; each message can still change the read receipt in the composer. */
export function ComposeDefaultsSettings() {
	const { t } = useLanguage();
	const [preferences, setPreferences] = useState<ComposePreferences>({ trackOpensDefault: false, undoSendSeconds: DEFAULT_UNDO_SEND_SECONDS });
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let active = true;
		void loadComposePreferences()
			.then((loaded) => {
				if (active) setPreferences(loaded);
			})
			.catch(() => {
				if (active) setError(t("settings.compose.failed"));
			})
			.finally(() => {
				if (active) setLoading(false);
			});
		return () => {
			active = false;
		};
	}, [t]);

	function change(patch: Partial<ComposePreferences>) {
		const previous = preferences;
		setPreferences({ ...preferences, ...patch });
		setSaving(true);
		setError(null);
		void updateComposePreferences(patch)
			.then(setPreferences)
			.catch((saveError) => {
				setPreferences(previous);
				setError(saveError instanceof Error && saveError.message === "MIGRATION_REQUIRED" ? t("settings.compose.migrationRequired") : t("settings.compose.failed"));
			})
			.finally(() => setSaving(false));
	}

	return (
		<div className="space-y-3">
			<label className="flex flex-wrap items-start gap-3 rounded-lg bg-surface-subtle p-3">
				<span className="min-w-0 flex-1 basis-32 wrap-anywhere">
					<span className="block text-sm font-medium text-fg">{t("settings.compose.trackOpensTitle")}</span>
					<span className="mt-1 block text-sm text-fg-muted">{t("settings.compose.trackOpensDescription")}</span>
				</span>
				{loading ? <Skeleton className="h-6 w-11 rounded-full" /> : <Switch
					checked={preferences.trackOpensDefault}
					disabled={loading || saving}
					onCheckedChange={(trackOpensDefault) => change({ trackOpensDefault })}
					aria-label={t("settings.compose.trackOpensTitle")}
				/>}
			</label>
			<div className="flex flex-wrap items-start gap-3 rounded-lg bg-surface-subtle p-3">
				<span className="min-w-0 flex-1 basis-32 wrap-anywhere">
					<label htmlFor="compose-undo-send" className="block text-sm font-medium text-fg">{t("settings.compose.undoTitle")}</label>
					<span className="mt-1 block text-sm text-fg-muted">{t("settings.compose.undoDescription")}</span>
				</span>
				{loading ? <Skeleton className="h-9 w-32 max-w-full" /> : <Select
					containerClassName="min-w-0 max-w-full"
					id="compose-undo-send"
					value={String(preferences.undoSendSeconds)}
					disabled={loading || saving}
					className="py-1.5 text-sm text-fg"
					onChange={(event) => {
						const undoSendSeconds = parseUndoSendSeconds(event.target.value);
						if (undoSendSeconds !== null) change({ undoSendSeconds });
					}}
				>
					{UNDO_SEND_OPTIONS.map((seconds) => (
						<option key={seconds} value={seconds}>
							{seconds === 0 ? t("settings.compose.undoOff") : t("settings.compose.undoSeconds", { seconds })}
						</option>
					))}
				</Select>}
			</div>
			{error && <p role="alert" className="px-4 text-sm text-red-600">{error}</p>}
		</div>
	);
}
