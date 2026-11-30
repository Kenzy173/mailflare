"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLanguage } from "@/components/language-provider";
import { useSelfHostedFeatures } from "@/components/providers";
import type { LicenseStatus } from "@/lib/licenses/types";
import { loadLicenseIndicatorStatus } from "./license-indicator-utils";
import { LICENSE_STATUS_CHANGED_EVENT } from "@/lib/licenses/constants";

export function LicenseIndicator() {
	const selfHostedFeatures = useSelfHostedFeatures();
	return selfHostedFeatures ? null : <LicenseUpgradeLink />;
}

function LicenseUpgradeLink() {
	const { t } = useLanguage();
	const [license, setLicense] = useState<LicenseStatus | null>(null);

	useEffect(() => {
		let cancelled = false;

		function load() {
			void loadLicenseIndicatorStatus().then((nextLicense) => {
				if (!cancelled) setLicense(nextLicense);
			});
		}

		load();
		window.addEventListener(LICENSE_STATUS_CHANGED_EVENT, load);
		return () => {
			cancelled = true;
			window.removeEventListener(LICENSE_STATUS_CHANGED_EVENT, load);
		};
	}, []);

	if (!license || license.active || license.selfHostedFeatures) return null;

	return (
		<Link
				href="/licenses"
				className="rounded-full bg-accent-tint px-4 py-2 text-xs font-semibold uppercase tracking-wide text-accent-strong hover:bg-accent-selected"
			>
				{t("license.upgrade")}
			</Link>
	);
}
