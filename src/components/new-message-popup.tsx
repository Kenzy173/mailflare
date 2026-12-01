"use client";

import Link from "next/link";
import { Mail } from "@/components/icons";
import { ToastCard, ToastDismiss, zLayer } from "@/design-system";
import { cn } from "@/lib/utils";
import { getEmailDisplayName } from "@/lib/email/address";
import { useLanguage } from "@/components/language-provider";
import type { NewMessagePopupProps } from "./new-message-popup-types";

export function NewMessagePopup({
	notification,
	onDismiss,
}: NewMessagePopupProps) {
	const { t } = useLanguage();
	return (
		<div className={cn("toast-viewport", zLayer.toast)} data-position="top">
			<ToastCard
				icon={Mail}
				dismiss={<ToastDismiss label={t("notification.dismiss")} onClick={onDismiss} />}
			>
				<Link
					href={`/inbox/${notification.messageId}`}
					onClick={onDismiss}
					className="block rounded-sm text-fg hover:text-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
				>
					<span className="line-clamp-2">{notification.subject || t("list.noSubject")}</span>
					<span className="mt-1 block truncate text-xs font-normal text-fg-muted">
						{t("notification.from", { sender: notification.fromName ?? getEmailDisplayName(notification.from) })}
					</span>
					<span className="sr-only">{t("notification.newEmail")}</span>
				</Link>
			</ToastCard>
		</div>
	);
}
