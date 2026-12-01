"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";
import { useShowFullRecipientAddresses } from "@/components/messages/use-show-full-recipient-addresses";
import { useLanguage } from "@/components/language-provider";
import { Switch } from "@/components/ui/switch";

export function RecipientAddressSettings() {
	const { t } = useLanguage();
	const { enabled, error, isLoading, setEnabled } = useShowFullRecipientAddresses();
	const [saving, setSaving] = useState(false);
	const [saveError, setSaveError] = useState<string | null>(null);

	return (
		<div>
			<label className="flex flex-wrap items-start gap-3 rounded-lg bg-surface-subtle p-3">
				<span className="min-w-0 flex-1 basis-32 wrap-anywhere">
					<span className="block text-sm font-medium text-fg">{t("settings.recipient.title")}</span>
					<span className="mt-1 block text-sm text-fg-muted">
						{t("settings.recipient.description")}
					</span>
				</span>
				{isLoading ? <Skeleton className="h-6 w-11 rounded-full" /> : <Switch
					checked={enabled}
					disabled={isLoading || saving}
					onCheckedChange={(next) => {
						setSaving(true);
						setSaveError(null);
						void setEnabled(next)
							.catch((updateError) => setSaveError(updateError instanceof Error ? updateError.message : t("settings.recipient.failed")))
							.finally(() => setSaving(false));
					}}
					aria-label={t("settings.recipient.title")}
				/>}
			</label>
			{(saveError || error) && <p role="alert" className="mt-2 px-4 text-sm text-red-600">{saveError || error}</p>}
		</div>
	);
}
