"use client";

import { SkipToContent } from "@/components/skip-to-content";
import { useLanguage } from "@/components/language-provider";
import { AuthGuard } from "@/components/auth/auth-guard";
import { ComposeProvider } from "@/components/compose/compose-context";
import { FloatingComposer } from "@/components/compose/floating-composer";
import { MailSearchProvider } from "@/components/mail-search/mail-search-context";
import { MailboxProvider } from "@/components/mailbox-provider";
import { MailboxSelector } from "@/components/mailbox-selector";
import { LicenseIndicator } from "@/components/license-indicator";
import { AdminNav } from "@/components/admin-nav";
import { SidebarProvider } from "@/components/sidebar-state";
import clsx from "clsx";
import { usePathname } from "next/navigation";
import { adminPageTitles } from "@/components/admin-page-titles";
import { SidebarAside, MobileTopBar } from "@/components/sidebar-aside";
import { SidebarResizeBoundary } from "@/components/sidebar-resize-boundary";
import { ShortcutsProvider } from "@/components/shortcuts";
import { RouteTitle } from "@/components/route-title";

const primaryOnlyPrefixes = [
  "/agent",
  "/api-keys",
  "/webhooks",
  "/spam-filter",
  "/backups",
  "/branding",
  "/licenses",
  "/activity",
  "/audit-logs",
  "/general",
  "/ai-usage",
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t } = useLanguage();
  const pathname = usePathname();
  const overview = pathname === "/admin";
  const requirePrimary = primaryOnlyPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  const mobileTitleKey = adminPageTitles[pathname];
  const mobileTitle = mobileTitleKey ? t(mobileTitleKey) : undefined;

  return (
    <AuthGuard requireMailbox requireRole="admin" requirePrimary={requirePrimary}>
      <SidebarProvider expandedWidth={256} mobileOverlay>
      <MailboxProvider>
        <ComposeProvider>
          <MailSearchProvider>
          <ShortcutsProvider>
            <RouteTitle />
          <div className="safe-area grid h-dvh grid-cols-[minmax(0,1fr)] md:grid-cols-[var(--sidebar-width)_minmax(0,1fr)] overflow-hidden bg-canvas transition-[grid-template-columns]" style={{ transitionDuration: "var(--sidebar-transition-duration)" }}>
            <SkipToContent />
            <SidebarAside>
              <div className="h-full">
                <AdminNav />
              </div>
              <SidebarResizeBoundary />
            </SidebarAside>
            <div className="flex min-h-0 min-w-0 flex-col">
              <header className="z-90 flex h-16 shrink-0 items-center justify-end gap-2 pe-2 md:fixed md:end-4 md:top-2 md:h-auto md:gap-4 md:pe-0">
                <MobileTopBar title={overview ? t("account.admin") : mobileTitle} />
                <LicenseIndicator />
                <MailboxSelector />
              </header>
              <main id="main-content" tabIndex={-1} className={clsx("focus:outline-none min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain rounded-tl-3xl px-4 py-5 max-md:rounded-t-3xl md:px-6 md:py-10 lg:px-12", overview ? "max-md:bg-canvas max-md:pb-8 md:pt-16" : "page-flush max-md:bg-surface max-md:pb-24", mobileTitle && !overview && "max-md:[&_h1]:sr-only")}>
                <div className={clsx("w-full", overview ? "mx-auto max-w-6xl" : "max-w-3xl")}>{children}</div>
              </main>
            </div>
            <FloatingComposer />
          </div>
          </ShortcutsProvider>
          </MailSearchProvider>
        </ComposeProvider>
      </MailboxProvider>
      </SidebarProvider>
    </AuthGuard>
  );
}
