"use client";

import { PageHeader, type PageHeaderProps } from "@/design-system";
import { useSettingsModal } from "./settings-modal-context";

/** Subheadings used by components shared with the admin routes. */
export function useSettingsHeaderClass() {
	return useSettingsModal() ? "border-b border-line pb-3" : undefined;
}

export function SettingsHeading(props: PageHeaderProps) {
	return <PageHeader {...props} />;
}
