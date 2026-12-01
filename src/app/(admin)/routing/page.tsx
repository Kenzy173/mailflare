"use client";

import { Label, PageHeader, Panel, Skeleton } from "@/design-system";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLanguage } from "@/components/language-provider";
import { DomainRouting } from "@/components/settings/domain-routing/domain-routing";
import { RoutingRuleSelect } from "@/components/settings/domain-routing/routing-rule-select";
import { fetchAdminRoutingDomains } from "./utils";

export default function RoutingPage() {
	const { t } = useLanguage();
	const [domainId, setDomainId] = useState("");
	const domains = useQuery({
		queryKey: ["admin-routing-domains"],
		queryFn: fetchAdminRoutingDomains,
	});
	const availableDomains = domains.data?.domains ?? [];
	const selectedDomain = availableDomains.find((domain) => domain.id === domainId) ?? availableDomains[0];

	return (
		<div data-admin-form className="space-y-6">
			<PageHeader title={t("routingAdmin.title")} description={t("routingAdmin.description")} />

			<Panel asChild padding="none" className="p-4 sm:p-5">
				<section aria-label={t("routingAdmin.domain")}>
					{domains.isLoading ? (
						<Skeleton className="h-10 w-full" />
					) : domains.isError ? (
						<p role="alert" className="text-sm text-danger">{domains.error.message}</p>
					) : availableDomains.length === 0 ? (
						<p className="text-sm text-fg-muted">{t("routingAdmin.addDomainFirst")}</p>
					) : (
						<div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
							<div className="space-y-1">
							<Label htmlFor="routing-domain">{t("routingAdmin.managedDomain")}</Label>
								<p className="text-sm text-fg-muted">{t("routingAdmin.chooseDomain")}</p>
							</div>
							<RoutingRuleSelect
								id="routing-domain"
								containerClassName="w-full sm:w-56"
								value={selectedDomain?.id ?? ""}
								onChange={(event) => setDomainId(event.target.value)}
							>
								{availableDomains.map((domain) => (
									<option key={domain.id} value={domain.id}>
										{domain.hostname}
									</option>
								))}
							</RoutingRuleSelect>
						</div>
					)}
				</section>
			</Panel>

			{selectedDomain && <DomainRouting key={selectedDomain.id} domain={selectedDomain} />}
		</div>
	);
}
