import { normalizeEmailAddress } from "@/lib/email/address";
import { forwardedMarker, MAILFLARE_FORWARDED_HEADER } from "@/lib/email/account-forwarding";
import { inboundMessageId, inboundStorageKey } from "@/lib/email/inbound-id";
import { getOutboundProviderConfig, sendThroughProvider } from "@/lib/email/outbound-provider";
import { parseRawMime } from "@/lib/email/parse";
import { resendOmittedHeaders, resendSetsMessageId } from "@/lib/email/resend-api";

/** Resend requires a verified From domain, so wrap the original MIME in a new message. */
export async function forwardResendMail(
	env: CloudflareEnv,
	raw: ArrayBuffer,
	recipient: string,
	destination: string,
): Promise<boolean> {
	const target = normalizeEmailAddress(destination);
	if (!target || target === recipient || !resendSetsMessageId(env)
		|| resendOmittedHeaders(env).has(MAILFLARE_FORWARDED_HEADER.toLowerCase())) return false;
	try {
		const config = await getOutboundProviderConfig(env, recipient);
		if (config.provider !== "resend") return false;

		const original = await parseRawMime(raw);
		const forwardId = await inboundMessageId(await inboundStorageKey(raw, `${recipient}\0${target}`));
		const messageId = `<forward-${forwardId}@${recipient.split("@").at(-1)}>`;
		const marker = await forwardedMarker(env, { "message-id": messageId, from: recipient });
		const text = [`Forwarded message from ${original.fromAddr || "an unknown sender"}.`, original.text].filter(Boolean).join("\n\n");
		await sendThroughProvider(env, config, {
			from: recipient,
			to: [target],
			subject: `Fwd: ${original.subject || "(no subject)"}`,
			text,
			headers: { "Message-ID": messageId, [MAILFLARE_FORWARDED_HEADER]: marker },
			attachments: [{ filename: "forwarded-message.eml", type: "message/rfc822", content: raw, disposition: "attachment" }],
		}, `forward-${forwardId}`, AbortSignal.timeout(10_000));
		return true;
	} catch (error) {
		console.error("Resend forwarding failed", error);
		return false;
	}
}
