"use client";

import { useId, useState } from "react";
import { AlertTriangle, Check, ChevronDown, Minus } from "@/components/icons";
import { useLanguage } from "@/components/language-provider";
import { Button, DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from "@/design-system";
import type { ProviderSectionProps } from "./types";
import { readSectionOpen, writeSectionOpen } from "./utils";
import { cn } from "@/lib/utils";

/** One mail direction: a status header with a service dropdown, then the selected service's setup. */
export default function ProviderSection<T extends string>({ title, hint, ok, value, options, disabled, onChange, cleanups, error, storageKey, children }: ProviderSectionProps<T>) {
	const { t } = useLanguage();
	const setupId = useId();
	const selected = options.find((option) => option.id === value);
	const selectedTitle = selected?.title ?? t("domains.notSelected");
	const choices = [...options, { id: "none" as const, title: t("domains.notSelected"), description: "" }];
	const [chosenOpen, setChosenOpen] = useState(() => readSectionOpen(storageKey));
	// Decided by the first known status and then kept, so finishing a setup does not close it mid-use.
	const [defaultOpen, setDefaultOpen] = useState<boolean | null>(null);
	if (defaultOpen === null && ok !== null) setDefaultOpen(!ok);
	const open = chosenOpen ?? defaultOpen ?? true;

	function toggle() {
		writeSectionOpen(storageKey, !open);
		setChosenOpen(!open);
	}

	// A newly picked service starts from its own default, so its setup is not hidden by an old choice.
	function pick(next: T | "none") {
		writeSectionOpen(storageKey, null);
		setChosenOpen(null);
		setDefaultOpen(null);
		onChange(next);
	}

	return (
		<section className="min-w-0 border-t border-line pt-4 text-sm">
			<div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
				<Button type="button" variant="ghost" aria-expanded={open} aria-controls={setupId} onClick={toggle} className="h-auto min-h-11 min-w-0 flex-1 basis-48 items-start justify-start gap-2 whitespace-normal px-2 py-2 text-start hover:bg-surface-muted">
					{ok === null ? (
						<Minus className="mt-0.5 size-4 shrink-0 text-fg-muted" aria-hidden="true" />
					) : ok ? (
						<Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
					) : (
						<AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
					)}
					<span className="min-w-0">
						<span className="flex items-center gap-1.5 font-semibold text-fg">
							{title}
							<ChevronDown className={cn("size-4 shrink-0 text-fg-muted", open && "rotate-180")} aria-hidden="true" />
						</span>
						{ok !== null && <span className="sr-only">{t(ok ? "domains.setUp" : "domains.needsSetup")}</span>}
						<span className="block text-xs font-normal text-fg-muted">{hint}</span>
					</span>
				</Button>
				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<Button type="button" variant="outline" size="sm" className="min-h-11 max-w-full gap-1.5 whitespace-normal text-sm text-fg-secondary" disabled={disabled} aria-label={`${title}: ${selectedTitle}`}>
							{selectedTitle}
							<ChevronDown className="size-4 shrink-0" aria-hidden="true" />
						</Button>
					</DropdownMenuTrigger>
					<DropdownMenuContent className="max-w-80">
						{choices.map((choice) => (
							<DropdownMenuCheckboxItem
								key={choice.id}
								checked={choice.id === (selected?.id ?? "none")}
								onCheckedChange={(checked) => { if (checked) pick(choice.id as T | "none"); }}
							>
								<span className="block font-medium text-fg">{choice.title}</span>
								{choice.description && <span className="block text-xs text-fg-muted">{choice.description}</span>}
							</DropdownMenuCheckboxItem>
						))}
					</DropdownMenuContent>
				</DropdownMenu>
			</div>
			{/* Hidden rather than unmounted: the setup inside reports the status shown above. */}
			<div id={setupId} hidden={!open || !selected} className="mt-3">{selected && children}</div>
			{error && <p role="alert" className="mt-2 text-xs text-danger">{error}</p>}
			{open && cleanups.map((cleanup) => (
				<div key={cleanup.title} className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs text-fg-muted">
					<span>{t("domains.stillSetUp", { title: cleanup.title })}</span>
					<Button size="sm" variant="outline" className="min-h-11" disabled={cleanup.busy || cleanup.disabled} onClick={cleanup.onClick}>
						{cleanup.busy ? t("domains.removing") : t("domains.cleanUp")}
					</Button>
				</div>
			))}
		</section>
	);
}
