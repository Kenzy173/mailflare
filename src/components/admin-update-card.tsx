"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, ChevronDown, CircleX, Database } from "@/components/icons";
import { useLanguage } from "@/components/language-provider";
import { Button, Label, Panel, SectionHeading, Select, Skeleton, Switch } from "@/design-system";
import { cn } from "@/lib/utils";
import {
	applyDatabaseMigrations,
	getApplicationUpdateStatus,
	getMigrationStatus,
	saveUpdateSettings,
	triggerApplicationUpdate,
} from "./admin-update-card-utils";
import type { MigrationStatusResponse, UpdateStatusResponse, UpdateWorkflowResponse } from "./admin-update-card-types";

export function AdminUpdateCard({ className }: { className?: string }) {
	const { t } = useLanguage();
	const [status, setStatus] = useState<UpdateStatusResponse>();
	const [result, setResult] = useState<UpdateWorkflowResponse>();
	const [error, setError] = useState("");
	const [migrationError, setMigrationError] = useState("");
	const [migrationStatus, setMigrationStatus] = useState<MigrationStatusResponse>();
	const [isChecking, setIsChecking] = useState(true);
	const [isCheckingMigrations, setIsCheckingMigrations] = useState(true);
	const [isPending, setIsPending] = useState(false);
	const [isMigrating, setIsMigrating] = useState(false);

	useEffect(() => {
		let isActive = true;

		getApplicationUpdateStatus()
			.then((updateStatus) => {
				if (isActive) setStatus(updateStatus);
			})
			.catch((statusError) => {
				if (isActive) {
					setError(statusError instanceof Error ? statusError.message : t("update.checkFailed"));
				}
			})
			.finally(() => {
				if (isActive) setIsChecking(false);
			});

		getMigrationStatus()
			.then((databaseStatus) => {
				if (isActive) setMigrationStatus(databaseStatus);
			})
			.catch((statusError) => {
				if (isActive) {
					setMigrationError(statusError instanceof Error ? statusError.message : t("update.migrationCheckFailed"));
				}
			})
			.finally(() => {
				if (isActive) setIsCheckingMigrations(false);
			});

		return () => {
			isActive = false;
		};
	}, []);

	async function handleUpdate() {
		setError("");
		setResult(undefined);
		setIsPending(true);

		try {
			setResult(await triggerApplicationUpdate());
		} catch (updateError) {
			setError(updateError instanceof Error ? updateError.message : t("update.startFailed"));
		} finally {
			setIsPending(false);
		}
	}

	async function handleSettings(values: { autoUpdate?: boolean; channel?: "release" | "commit" }) {
		setError("");
		try {
			await saveUpdateSettings(values);
			setStatus((current) => (current ? { ...current, ...(values.autoUpdate !== undefined && { autoUpdate: values.autoUpdate }), ...(values.channel && { channel: values.channel }) } : current));
			if (values.channel) {
				setIsChecking(true);
				setStatus(await getApplicationUpdateStatus());
			}
		} catch (toggleError) {
			setError(toggleError instanceof Error ? toggleError.message : t("update.autoUpdateFailed"));
		} finally {
			setIsChecking(false);
		}
	}

	async function handleMigrate() {
		setMigrationError("");
		setIsMigrating(true);
		try {
			setMigrationStatus(await applyDatabaseMigrations());
		} catch (migrationFailure) {
			setMigrationError(
				migrationFailure instanceof Error ? migrationFailure.message : t("update.migrateFailed"),
			);
		} finally {
			setIsMigrating(false);
		}
	}

	const canUpdateApplication = !isChecking && status?.configured && status.available;
	const hasConfiguration = !!status?.configuration?.length;
	const pendingMigrations = migrationStatus?.pending.length ?? 0;
	const hasUnknownMigrations = !!migrationStatus?.unknown.length;
	const applicationStatus = status?.currentVersion ? t("update.installedVersion", { version: status.currentVersion }) : null;

	return (
		<section aria-label={t("update.maintenance")} className={cn("min-w-0 space-y-3", className)}>
			<SectionHeading title={t("update.maintenance")} className="[&_h2]:text-base" />
			<Panel padding="none" className="divide-y divide-line-subtle">
				<div className="flex min-h-14 flex-wrap items-center justify-between gap-2 px-4 py-3">
					<div className="min-w-0">
						<p className="text-sm font-medium text-fg">{t("update.application")}</p>
						{isChecking ? (
							<Skeleton className="mt-1 h-4 w-24 motion-reduce:animate-none" aria-label={t("common.loading")} />
						) : applicationStatus && (
							<p className="break-words text-sm text-fg-muted">{applicationStatus}</p>
						)}
					</div>
					{canUpdateApplication && (
						<Button type="button" size="sm" onClick={handleUpdate} disabled={isPending}>
							{isPending ? t("update.starting") : t("update.updateButton")}
						</Button>
					)}
					{canUpdateApplication && (
						<p className="basis-full break-words text-sm text-fg-muted" role="status">
							{status.channel === "commit"
								? t("update.availableCommits", { count: status.commitsBehind ?? 0, target: status.targetVersion })
								: t("update.available", { target: status.targetVersion, current: status.currentVersion })}
						</p>
					)}
					{error && <p role="alert" className="basis-full break-words text-sm text-danger">{error}</p>}
				</div>

				<div className="flex min-h-14 flex-wrap items-center justify-between gap-2 px-4 py-3">
					<div className="min-w-0">
						<p className="text-sm font-medium text-fg">{t("update.database")}</p>
						{isCheckingMigrations ? (
							<Skeleton className="mt-1 h-4 w-24 motion-reduce:animate-none" aria-label={t("common.loading")} />
						) : (
							<div aria-live="polite">
								{migrationStatus?.ready && (
									<p className="flex items-center gap-1.5 text-sm text-fg-muted">
										<CheckCircle2 size={14} className="shrink-0 text-success" aria-hidden="true" />
										{t("update.schemaCurrent")}
									</p>
								)}
								{pendingMigrations > 0 && !hasUnknownMigrations && (
									<p className="flex items-center gap-1.5 text-sm text-fg-muted">
										<Database size={14} className="shrink-0 text-warning" aria-hidden="true" />
										{t("update.pendingMigrations", { count: pendingMigrations })}
									</p>
								)}
								{hasUnknownMigrations && <p className="text-sm text-danger">{t("update.deployMatching")}</p>}
							</div>
						)}
					</div>
					{!isCheckingMigrations && pendingMigrations > 0 && !hasUnknownMigrations && (
						<Button type="button" size="sm" variant="outline" onClick={handleMigrate} disabled={isMigrating}>
							{isMigrating ? t("update.updatingDatabase") : t("update.updateDatabase")}
						</Button>
					)}
					{migrationError && <p role="alert" className="basis-full break-words text-sm text-danger">{migrationError}</p>}
				</div>

				{hasConfiguration && (
					<details className="group">
						<summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-b-xl px-4 py-2 text-sm font-medium text-fg-secondary hover:bg-surface-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus [&::-webkit-details-marker]:hidden">
							{t("update.settings")}
							<ChevronDown size={16} className="shrink-0 group-open:rotate-180" aria-hidden="true" />
						</summary>
						<div className="space-y-4 border-t border-line-subtle p-4">
							{!status.configured && <p className="text-sm text-fg-muted">{t("update.completeConfig")}</p>}
							<ul className="space-y-2">
								{status.configuration?.map((item) => (
									<li key={item.name} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
										{item.configured ? (
											<CheckCircle2 size={14} className="shrink-0 text-success" aria-hidden="true" />
										) : (
											<CircleX size={14} className="shrink-0 text-danger" aria-hidden="true" />
										)}
										<code className="min-w-0 flex-1 break-words text-fg-secondary">{item.name}</code>
										<span className="text-fg-muted">{t(item.configured ? "update.configured" : "update.missing")}</span>
									</li>
								))}
							</ul>
							<div className="flex items-center justify-between gap-3">
								<div className="min-w-0">
									<Label htmlFor="admin-auto-update">{t("update.autoUpdate")}</Label>
									<p className="mt-1 text-xs text-fg-muted">{t("update.autoUpdateHint")}</p>
								</div>
								<Switch
									id="admin-auto-update"
									className="shrink-0"
									checked={!!status.autoUpdate}
									onCheckedChange={(autoUpdate) => void handleSettings({ autoUpdate })}
								/>
							</div>
							<div className="flex flex-wrap items-center justify-between gap-2">
								<Label htmlFor="update-channel">{t("update.channel")}</Label>
								<Select
									id="update-channel"
									value={status.channel ?? "release"}
									disabled={isChecking}
									onChange={(event) => void handleSettings({ channel: event.target.value === "commit" ? "commit" : "release" })}
									containerClassName="max-w-full border-line bg-surface"
									className="min-h-9 text-sm text-fg-secondary"
								>
									<option value="release">{t("update.channelRelease")}</option>
									<option value="commit">{t("update.channelCommit")}</option>
								</Select>
							</div>
						</div>
					</details>
				)}

				{result?.ok && (
					<p role="status" className="break-words px-4 py-3 text-sm text-success">
						{t("update.started", { repo: result.repository, ref: result.ref })}{" "}
						{result.runUrl && (
							<a className="font-medium underline focus-visible:outline-focus" href={result.runUrl} target="_blank" rel="noreferrer">
								{t("update.viewWorkflow")}
								<span className="sr-only"> ({t("common.opensInNewTab")})</span>
							</a>
						)}
					</p>
				)}
			</Panel>
		</section>
	);
}
