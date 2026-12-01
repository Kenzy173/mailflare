"use client";

import AccountPage from "@/app/(settings)/settings/account/page";
import InboxPage from "@/app/(settings)/settings/inbox/page";
import SecurityPage from "@/app/(settings)/settings/security/page";
import ApiKeysPage from "@/app/(settings)/settings/api-keys/page";
import AppPasswordsPage from "@/app/(settings)/settings/app-passwords/page";
import McpCredentialsPage from "@/app/(settings)/settings/mcp-credentials/page";
import RulesPage from "@/app/(settings)/settings/rules/page";
import MailboxesPage from "@/app/(admin)/mailboxes/page";
import ImportPage from "@/app/(settings)/settings/import/page";
import ExportPage from "@/app/(settings)/settings/export/page";
import MailboxPage from "@/app/(admin)/mailboxes/[id]/page";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ComponentType } from "react";
import { Settings, X } from "@/components/icons";
import { useLanguage } from "@/components/language-provider";
import { Button, Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/design-system";
import { SettingsModalContext } from "./settings-modal-context";
import { getSettingsHref, parseSettingsParam, SETTINGS_PARAM, type SettingsSection } from "./settings-modal-utils";
import { SettingsNav } from "./settings-nav";

const PAGES: Record<SettingsSection, ComponentType> = {
	"account": AccountPage,
	"inbox": InboxPage,
	"security": SecurityPage,
	"api-keys": ApiKeysPage,
	"app-passwords": AppPasswordsPage,
	"mcp-credentials": McpCredentialsPage,
	"rules": RulesPage,
	"mailboxes": MailboxesPage,
	"import": ImportPage,
	"export": ExportPage,
};

/** Header button plus the settings modal, opened by the `?settings=` query parameter. */
export function SettingsModal() {
	const { t } = useLanguage();
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const search = searchParams.toString();
	const value = searchParams.get(SETTINGS_PARAM);
	const open = value !== null;
	const { section, mailboxId } = parseSettingsParam(value ?? "");
	const Page = PAGES[section];
	const label = t("account.settings");

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				const href = getSettingsHref(pathname, search, next ? "account" : null);
				if (next) router.push(href, { scroll: false });
				else router.replace(href, { scroll: false });
			}}
		>
			<DialogTrigger asChild>
				<Button type="button" variant="ghost" size="icon" className="size-11 shrink-0 rounded-lg text-fg-secondary" aria-label={label} title={label}>
					<Settings size={19} aria-hidden="true" />
				</Button>
			</DialogTrigger>
			<DialogContent
				aria-describedby={undefined}
				showCloseButton={false}
				className="settings-dialog safe-area flex flex-col overflow-hidden bg-canvas p-0 max-md:inset-0 max-md:h-dvh max-md:max-h-dvh max-md:w-full max-md:max-w-none max-md:translate-x-0 max-md:translate-y-0 max-md:rounded-none md:h-5/6 md:w-11/12 md:max-w-5xl md:rounded-xl md:p-0"
			>
				<header className="flex min-h-14 shrink-0 items-center justify-between gap-3 border-b border-line bg-surface px-4 md:px-5">
					<DialogTitle className="text-base text-fg">{label}</DialogTitle>
					<DialogClose asChild>
						<Button type="button" size="icon" variant="ghost" aria-label={t("navigation.close")} className="size-11 shrink-0 rounded-lg text-fg-muted hover:text-fg focus-visible:ring-focus focus-visible:ring-offset-0">
							<X size={19} aria-hidden="true" />
						</Button>
					</DialogClose>
				</header>
				<div className="flex min-h-0 min-w-0 flex-1 flex-col md:flex-row">
					<SettingsNav section={section} getHref={(next) => getSettingsHref(pathname, search, next)} />
					<div key={mailboxId ?? section} className="settings-workspace min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 md:px-7 md:py-6">
						<div className="mx-auto w-full max-w-3xl">
							<SettingsModalContext.Provider value={{ mailboxesBase: getSettingsHref(pathname, search, "mailboxes"), mailboxId }}>
								{mailboxId ? <MailboxPage /> : <Page />}
							</SettingsModalContext.Provider>
						</div>
					</div>
				</div>
			</DialogContent>
		</Dialog>
	);
}
