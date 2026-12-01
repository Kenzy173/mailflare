"use client";

import { usePathname } from "next/navigation";
import { SkipToContent } from "@/components/skip-to-content";
import { AuthGuard } from "@/components/auth/auth-guard";
import { ComposeProvider } from "@/components/compose/compose-context";
import { FloatingComposer } from "@/components/compose/floating-composer";
import { MailSearchProvider } from "@/components/mail-search/mail-search-context";
import { MailboxProvider } from "@/components/mailbox-provider";
import { MailboxSelector } from "@/components/mailbox-selector";
import { LicenseIndicator } from "@/components/license-indicator";
import { AdminBreadcrumbs, AdminMenu, AdminNav } from "@/components/admin-nav";
import { getAdminNavigation, getAdminRoute } from "@/components/admin-navigation";
import { useCurrentUser } from "@/hooks/use-current-user";
import { ShortcutsProvider } from "@/components/shortcuts";
import { RouteTitle } from "@/components/route-title";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const user = useCurrentUser();
  const location = getAdminRoute(pathname);
  const navigation = getAdminNavigation(location, user);
  const isOverview = location.groupId === "overview";

  return (
    <AuthGuard requireMailbox requireRole="admin" requirePrimary={location.route?.permission === "primary"}>
      <MailboxProvider>
        <ComposeProvider>
          <MailSearchProvider>
            <ShortcutsProvider>
              <RouteTitle />
              <div className="safe-area flex h-dvh overflow-hidden bg-canvas">
                <SkipToContent />
                <AdminNav navigation={navigation} />
                <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                  <header className="z-90 flex h-16 shrink-0 items-center gap-2 border-b border-line bg-surface px-3 md:gap-4 md:px-6 lg:px-8">
                    <AdminMenu navigation={navigation} />
                    <AdminBreadcrumbs navigation={navigation} />
                    <LicenseIndicator />
                    <MailboxSelector />
                  </header>
                  <main id="main-content" tabIndex={-1} data-admin-settings={isOverview ? undefined : ""} className="admin-workspace min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-6 pb-24 focus:outline-none md:px-6 md:py-8 lg:px-8">
                    <div className={isOverview ? "mx-auto w-full max-w-6xl" : "mx-auto w-full max-w-5xl"}>{children}</div>
                  </main>
                </div>
                <FloatingComposer />
              </div>
            </ShortcutsProvider>
          </MailSearchProvider>
        </ComposeProvider>
      </MailboxProvider>
    </AuthGuard>
  );
}
