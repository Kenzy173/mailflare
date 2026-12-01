"use client";

import { useSyncExternalStore } from "react";
import { useLanguage } from "@/components/language-provider";
import type { TranslationKey } from "@/lib/i18n/types";
import { Select } from "@/design-system";
import {
	isThemePreference,
	readThemePreference,
	saveThemePreference,
	THEME_CHANGED_EVENT,
	type ThemePreference,
} from "@/components/theme-utils";

const OPTIONS: { value: ThemePreference; labelKey: TranslationKey }[] = [
	{ value: "system", labelKey: "settings.theme.system" },
	{ value: "light", labelKey: "settings.theme.light" },
	{ value: "dark", labelKey: "settings.theme.dark" },
];

function subscribeThemePreference(onChange: () => void) {
	window.addEventListener(THEME_CHANGED_EVENT, onChange);
	return () => window.removeEventListener(THEME_CHANGED_EVENT, onChange);
}

const serverThemePreference = (): ThemePreference => "system";

export function AppearanceSettings() {
	const { t } = useLanguage();
	const preference = useSyncExternalStore(subscribeThemePreference, readThemePreference, serverThemePreference);

	return (
		<label className="flex flex-wrap items-start gap-3 rounded-lg bg-surface-subtle p-3">
			<span className="min-w-0 flex-1 basis-32 wrap-anywhere max-md:basis-full">
				<span className="block text-sm font-medium text-fg">{t("settings.theme.label")}</span>
				<span className="mt-1 block text-sm text-fg-muted">
					{t("settings.theme.description")}
				</span>
			</span>
			<Select
				containerClassName="min-w-0 max-w-full max-md:w-full"
				value={preference}
				aria-label={t("settings.theme.label")}
				className="py-1.5 text-sm text-fg max-md:min-h-11"
				onChange={(event) => {
					const next = event.target.value;
					if (!isThemePreference(next)) return;
					saveThemePreference(next);
				}}
			>
				{OPTIONS.map((option) => (
					<option key={option.value} value={option.value}>
						{t(option.labelKey)}
					</option>
				))}
			</Select>
		</label>
	);
}
