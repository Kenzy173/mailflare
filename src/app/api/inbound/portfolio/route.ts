import { createMimeMessage, Mailbox } from "mimetext/browser";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { messages } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { timingSafeEqual } from "@/lib/auth/totp";
import { getEnv } from "@/lib/cloudflare";
import { processInboundMessage } from "@/lib/email/inbound";
import { inboundMessageId, inboundStorageKey } from "@/lib/email/inbound-id";
import { readHeaderMap } from "@/lib/email/provider-trace";
import { resolveInboundAddress } from "@/lib/email/routing";
import { RequestBodyTooLargeError } from "@/lib/http/errors";
import { readJsonBody } from "@/lib/http/request";

const RECIPIENT = "connect@thekehindemola.dev";
const SENDER = "portfolio-form@thekehindemola.dev";
const submissionSchema = z.object({
	id: z.string().uuid(),
	createdAt: z.string().datetime(),
	name: z.string().trim().min(1).max(120),
	email: z.string().trim().email().max(254),
	subject: z.string().trim().min(1).max(180).regex(/^[^\r\n]+$/),
	message: z.string().trim().min(1).max(4_000),
	clientIp: z.string().max(64).regex(/^[0-9a-f:.]+$/i).optional(),
});

export async function POST(request: Request) {
	const env = getEnv();
	const secret = env.PORTFOLIO_CONTACT_SECRET?.trim();
	if (!secret) return NextResponse.json({ error: "Contact delivery is unavailable" }, { status: 503 });
	if (!timingSafeEqual(request.headers.get("authorization") ?? "", `Bearer ${secret}`)) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	let body: unknown;
	try {
		body = await readJsonBody(request, 32 * 1024);
	} catch (error) {
		return NextResponse.json({ error: "Invalid submission" }, { status: error instanceof RequestBodyTooLargeError ? 413 : 400 });
	}
	const parsed = submissionSchema.safeParse(body);
	if (!parsed.success) return NextResponse.json({ error: "Invalid submission" }, { status: 400 });
	const { id, createdAt, name, email, subject, message, clientIp } = parsed.data;
	if (env.LOGIN_RATE_LIMIT && !(await env.LOGIN_RATE_LIMIT.limit({ key: `portfolio-contact:${clientIp ?? "unknown"}` })).success) {
		return NextResponse.json({ error: "Too many submissions" }, { status: 429 });
	}

	const mime = createMimeMessage();
	mime.setSender({ name: "Portfolio contact form", addr: SENDER });
	mime.setRecipient(RECIPIENT);
	mime.setSubject(subject);
	mime.setHeader("Reply-To", new Mailbox(email));
	mime.setHeader("Date", new Date(createdAt).toUTCString());
	mime.setHeader("Message-ID", `<${id}@thekehindemola.dev>`);
	mime.addMessage({ contentType: "text/plain", data: `Name: ${name}\nEmail: ${email}\n\n${message}` });

	const raw = new TextEncoder().encode(mime.asRaw()).buffer;
	const headers = readHeaderMap(raw);
	const db = getDb(env);
	const route = await resolveInboundAddress(db, RECIPIENT, SENDER, { headers });
	if (route?.action === "reject" || route?.mailbox?.localPart !== "connect" || route.mailbox.hostname !== "thekehindemola.dev") {
		return NextResponse.json({ error: "Contact mailbox is unavailable" }, { status: 503 });
	}

	const mailboxId = route.mailbox.mailboxId;
	const rawR2Key = await inboundStorageKey(raw, mailboxId);
	await env.BUCKET.put(rawR2Key, raw, { httpMetadata: { contentType: "message/rfc822" } });
	await processInboundMessage(env, { from: SENDER, to: RECIPIENT, rawR2Key, headers });

	const [stored] = await db.select({ id: messages.id }).from(messages)
		.where(and(eq(messages.id, await inboundMessageId(rawR2Key)), eq(messages.mailboxId, mailboxId)))
		.limit(1);
	if (!stored) return NextResponse.json({ error: "Message could not be stored" }, { status: 502 });
	return NextResponse.json({ ok: true }, { status: 201 });
}
