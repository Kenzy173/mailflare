"use client";

import packageJson from "../../package.json";
import { useSidebar } from "./sidebar-state";
import { useShortcuts } from "./shortcuts";
import { Keyboard } from "@/components/icons";
import { Button } from "@/design-system";
import { useLanguage } from "./language-provider";

export function SidebarFooter({ onOpenShortcuts }: { onOpenShortcuts?: () => void }) {
	const { t } = useLanguage();
	const { minimal } = useSidebar();
	const { openHelpModal, shortcutsEnabled, shortcutsPreferenceLoading } = useShortcuts();
	if (minimal) return null;

  return (
    <div className="px-3 pt-3 flex flex-col gap-2">
      {shortcutsEnabled && !shortcutsPreferenceLoading && (
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            onOpenShortcuts?.();
            openHelpModal();
          }}
          className="h-auto min-h-8 w-full justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs font-normal text-fg-muted hover:bg-surface-muted hover:text-fg"
        >
          <span className="flex items-center gap-1.5">
            <Keyboard className="size-3.5 text-fg-subtle" aria-hidden="true" />
            {t("navigation.shortcuts")}
          </span>
          <kbd className="rounded-md border border-line bg-surface px-1.5 py-0.5 font-mono text-xs text-fg-muted">
            ?
          </kbd>
        </Button>
      )}
      <PoweredBy />
    </div>
  );
}

/** The "Powered by Mailflare vX" credit, shared by the mail and Drive sidebars. */
export function PoweredBy({ className = "px-1" }: { className?: string }) {
	const { t } = useLanguage();
	return (
      <p className={`${className} text-[11px] text-neutral-500`}>
        {t("navigation.poweredBy")}{" "}
        <a
          href={`https://mailflare.co/?ref=${typeof window !== "undefined" ? location.hostname : ""}&v=${packageJson.version}`}
          target="_blank"
          className="hover:underline text-neutral-500"
          rel="noreferrer"
        >
          Mailflare v{packageJson.version}
        </a>
      </p>
	);
}
