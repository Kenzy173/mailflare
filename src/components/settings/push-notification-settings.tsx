"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useEffect, useState } from "react";
import { useLanguage } from "@/components/language-provider";
import { Switch } from "@/components/ui/switch";
import {
	disablePushNotifications,
	enablePushNotifications,
	getPushState,
} from "@/lib/push/client";

type State = {
	loading: boolean;
	supported: boolean;
	configured: boolean;
	permission: NotificationPermission | "unsupported";
	subscribed: boolean;
	error: string | null;
};

const initialState: State = {
	loading: true,
	supported: false,
	configured: false,
	permission: "unsupported",
	subscribed: false,
	error: null,
};

export function PushNotificationSettings() {
	const { t } = useLanguage();
	const [state, setState] = useState<State>(initialState);

	useEffect(() => {
		let cancelled = false;
		getPushState()
			.then((next) => {
				if (!cancelled) setState({ ...next, loading: false, error: null });
			})
			.catch((error) => {
				if (!cancelled) {
					setState((current) => ({
						...current,
						loading: false,
						error: error instanceof Error ? error.message : t("settings.push.loadFailed"),
					}));
				}
			});
		return () => {
			cancelled = true;
		};
		// Translations are only read when an error happens; reloading push state on a language change is not needed.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const disabled =
		state.loading ||
		!state.supported ||
		(!state.configured && !state.subscribed) ||
		(state.permission === "denied" && !state.subscribed);
	let description = t("settings.push.description");
	if (state === initialState) description = t("settings.push.description");
	else if (!state.supported) description = t("settings.push.unsupported");
	else if (!state.configured) description = t("settings.push.notConfigured");
	else if (state.permission === "denied") description = t("settings.push.blocked");

	return (
		<div>
			<label className="flex flex-wrap items-start gap-3 rounded-lg bg-surface-subtle p-3">
				<span className="min-w-0 flex-1 basis-32 wrap-anywhere">
					<span className="block text-sm font-medium text-fg">{t("settings.push.title")}</span>
					<span className="mt-1 block text-sm text-fg-muted">{description}</span>
				</span>
				{state === initialState ? <Skeleton className="h-6 w-11 rounded-full" /> : <Switch
					checked={state.subscribed}
					disabled={disabled}
					onCheckedChange={(enabled) => {
						setState((current) => ({ ...current, loading: true, error: null }));
						void (enabled ? enablePushNotifications() : disablePushNotifications())
							.then(() => getPushState())
							.then((next) => setState({ ...next, loading: false, error: null }))
							.catch((error) => {
								setState((current) => ({
									...current,
									loading: false,
									error: error instanceof Error ? error.message : t("settings.push.updateFailed"),
								}));
							});
					}}
					aria-label={t("settings.push.toggleLabel")}
				/>}
			</label>
			{state.error && <p role="alert" className="mt-2 px-4 text-sm text-red-600">{state.error}</p>}
		</div>
	);
}
