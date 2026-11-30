"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "@/components/icons";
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
import { adminPageTitles } from "@/components/admin-page-titles";
import { SidebarAside, MobileMenuButton } from "@/components/sidebar-aside";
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
  const requirePrimary = primaryOnlyPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  const sectionKey = adminPageTitles[`/${pathname.split("/")[1]}`];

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
                  <SidebarAside className="border-e border-line bg-surface!">
                    <div className="h-full">
                      <AdminNav />
                    </div>
                    <SidebarResizeBoundary />
                  </SidebarAside>
                  <div className="flex min-h-0 min-w-0 flex-col">
                    <header className="z-90 flex h-16 shrink-0 items-center gap-2 border-b border-line bg-surface px-3 md:gap-4 md:px-6 lg:px-8">
                      <MobileMenuButton showHomeLink={false} />
                      <nav aria-label={t("account.admin")} className="flex min-w-0 flex-1 items-center gap-2 text-sm text-fg-muted">
                        <Link href="/admin" className="shrink-0 rounded-md px-1 py-2 font-medium text-fg-secondary hover:bg-surface-muted focus-visible:outline-focus">
                          {t("account.admin")}
                        </Link>
                        {sectionKey && (
                          <>
                            <ChevronRight size={14} aria-hidden="true" className="shrink-0 rtl:rotate-180" />
                            <span className="min-w-0 truncate font-medium text-fg" aria-current="page">
                              {t(sectionKey)}
                            </span>
                          </>
                        )}
                      </nav>
                      <LicenseIndicator />
                      <MailboxSelector />
                    </header>
                    <main id="main-content" tabIndex={-1} className="admin-workspace min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-6 pb-24 focus:outline-none md:px-6 md:py-8 lg:px-8">
                      <div className="mx-auto w-full max-w-6xl">{children}</div>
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
