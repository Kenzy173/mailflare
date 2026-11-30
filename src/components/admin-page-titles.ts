import type { TranslationKey } from "@/lib/i18n/types";

// Section names used in the admin breadcrumb. Detail pages use their parent section.
export const adminPageTitles: Record<string, TranslationKey> = {
	"/admin": "admin.nav.overview",
	"/mailboxes": "admin.nav.mailboxes",
	"/domains": "admin.nav.domains",
	"/deliverability": "admin.nav.deliverability",
	"/routing": "admin.nav.routing",
	"/webhooks": "admin.nav.webhooks",
	"/spam-filter": "admin.nav.spamFilter",
	"/api-keys": "admin.section.apiKeysTitle",
	"/general": "admin.nav.general",
	"/agent": "admin.nav.agent",
	"/accounts": "admin.nav.accounts",
	"/activity": "admin.nav.activity",
	"/backups": "admin.nav.backups",
	"/branding": "admin.nav.branding",
	"/licenses": "admin.nav.licenses",
	"/ai-usage": "admin.page.aiUsage",
};
