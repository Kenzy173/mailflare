import {
	Activity, Bot, DatabaseBackup, Globe2, KeyRound, Mail, Palette, Route,
	Settings, ShieldAlert, ShieldCheck, Users, Webhook,
} from "@/components/icons";
import type { CurrentUser } from "@/hooks/use-current-user";
import type { TranslationKey } from "@/lib/i18n/types";
import { accountSettingsNavItems, getAccountSettingsHref, isActiveAccountSettingsPath } from "./accounts/account-settings-nav-utils";

type AdminRoute = {
	href: string;
	labelKey: TranslationKey;
	icon?: typeof Settings;
	permission?: "primary" | "domains";
	parentHref?: string;
	hidden?: boolean;
};

type AdminGroup = {
	id: "overview" | "email" | "administration" | "branding" | "licenses";
	labelKey: TranslationKey;
	icon: typeof Settings;
	routes: AdminRoute[];
};

const groups: AdminGroup[] = [
	{
		id: "overview", labelKey: "admin.nav.overview", icon: Activity,
		routes: [{ href: "/admin", labelKey: "admin.nav.overview" }],
	},
	{
		id: "email", labelKey: "admin.nav.email", icon: Mail,
		routes: [
			{ href: "/mailboxes", labelKey: "admin.nav.mailboxes", icon: Mail },
			{ href: "/domains", labelKey: "admin.nav.domains", icon: Globe2, permission: "domains" },
			{ href: "/deliverability", labelKey: "admin.nav.deliverability", icon: ShieldAlert, permission: "domains" },
			{ href: "/routing", labelKey: "admin.nav.routing", icon: Route, permission: "domains" },
			{ href: "/webhooks", labelKey: "admin.nav.webhooks", icon: Webhook, permission: "primary" },
			{ href: "/spam-filter", labelKey: "admin.nav.spamFilter", icon: ShieldCheck, permission: "primary" },
		],
	},
	{
		id: "administration", labelKey: "admin.nav.administration", icon: Settings,
		routes: [
			{ href: "/accounts", labelKey: "admin.nav.accounts", icon: Users },
			{ href: "/general", labelKey: "admin.nav.general", icon: Settings, permission: "primary" },
			{ href: "/agent", labelKey: "admin.nav.agent", icon: Bot, permission: "primary" },
			{ href: "/api-keys", labelKey: "admin.nav.apiKeys", icon: KeyRound, permission: "primary" },
			{ href: "/activity", labelKey: "admin.nav.activity", icon: Activity, permission: "primary" },
			{ href: "/backups", labelKey: "admin.nav.backups", icon: DatabaseBackup, permission: "primary" },
			{ href: "/ai-usage", labelKey: "admin.page.aiUsage", parentHref: "/agent", permission: "primary" },
			{ href: "/audit-logs", labelKey: "admin.nav.activity", parentHref: "/activity", permission: "primary" },
		],
	},
	{
		id: "branding", labelKey: "admin.nav.branding", icon: Palette,
		routes: [{ href: "/branding", labelKey: "admin.nav.branding", permission: "primary" }],
	},
	{
		id: "licenses", labelKey: "admin.nav.licenses", icon: ShieldCheck,
		routes: [{ href: "/licenses", labelKey: "admin.nav.licenses", permission: "primary", hidden: true }],
	},
];

function canSeeRoute(route: AdminRoute, user: CurrentUser | null) {
	if (route.hidden || route.parentHref) return false;
	if (route.permission === "primary") return !!user?.isPrimaryAdmin;
	if (route.permission === "domains") return !!(user?.isPrimaryAdmin || user?.canManageDomains);
	return true;
}

export function getAdminRoute(pathname: string) {
	const [, section, detail] = pathname.split("/");
	const href = `/${section}`;
	const group = groups.find(({ routes }) => routes.some((item) => item.href === href));
	const route = group?.routes.find((item) => item.href === href);
	const accountId = href === "/accounts" && detail ? detail : null;
	const accountRoute = accountId
		? accountSettingsNavItems.find(({ segment }) => isActiveAccountSettingsPath(pathname, getAccountSettingsHref(accountId, segment)))
		: undefined;

	return {
		pathname,
		route,
		groupId: group?.id,
		accountId,
		detailKey: accountRoute?.labelKey ?? (href === "/mailboxes" && detail ? "mailbox.title" : undefined),
	};
}

export function getAdminNavigation(location: ReturnType<typeof getAdminRoute>, user: CurrentUser | null) {
	const visibleGroups = groups.map((group) => ({
		...group,
		routes: group.routes.filter((route) => canSeeRoute(route, user)),
	})).filter((group) => group.routes.length > 0);
	const activeGroup = visibleGroups.find(({ id }) => id === location.groupId);
	const activeHref = location.route?.parentHref ?? location.route?.href;
	const activeSection = activeGroup?.routes.find(({ href }) => href === activeHref);
	const { accountId } = location;
	const accountLinks: AdminRoute[] = accountId
		? accountSettingsNavItems.map(({ segment, labelKey }) => ({
			href: getAccountSettingsHref(accountId, segment),
			labelKey,
		}))
		: [];

	return { ...location, visibleGroups, activeGroup, activeSection, accountLinks };
}

export type AdminNavigationState = ReturnType<typeof getAdminNavigation>;
