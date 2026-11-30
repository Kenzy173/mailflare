import assert from "node:assert/strict";
import test from "node:test";
import { loadApp } from "./helpers/real-db.mjs";

const { app, newDatabase } = await loadApp("self-hosted-features", `
	export { getLicenseEntitlements, getLicenseStatus } from "./src/lib/licenses/service.ts";
	export { intakeProviderMail } from "./src/lib/email/provider-intake.ts";
	export { isForwardedMarkerValid, MAILFLARE_FORWARDED_HEADER } from "./src/lib/email/account-forwarding.ts";
`);

const enabled = { MAILFLARE_SELF_HOSTED_FEATURES: "1" };

test("self-hosted features enable the four capabilities without activating a license", async (t) => {
	const { env } = await newDatabase(t);
	const local = { ...env, ...enabled };
	assert.deepEqual(await app.getLicenseEntitlements(local), {
		plan: "community",
		canCustomizeBranding: true,
		canManageAccounts: true,
		canShareMailboxes: true,
		accountSeatLimit: null,
		canForwardEmail: true,
	});
	const status = await app.getLicenseStatus(local);
	assert.equal(status.active, false);
	assert.equal(status.selfHostedFeatures, true);
});

test("the existing Pro and Community behavior is preserved outside self-hosted mode", async (t) => {
	const { env, sqlite } = await newDatabase(t);
	assert.equal((await app.getLicenseEntitlements(env)).canManageAccounts, false);
	sqlite.prepare("UPDATE license_settings SET plan = 'pro', state = 'active', seat_limit = 3 WHERE id = 'default'").run();
	assert.deepEqual(await app.getLicenseEntitlements(env), {
		plan: "pro",
		canCustomizeBranding: true,
		canManageAccounts: true,
		canShareMailboxes: false,
		accountSeatLimit: 3,
		canForwardEmail: true,
	});
	assert.equal((await app.getLicenseStatus(env)).selfHostedFeatures, false);
});

const inbox = "hello@example.com";
const rawEmail = (headers, text) => new TextEncoder().encode(`${headers.join("\r\n")}\r\n\r\n${text}`).buffer;

async function forwardingFixture(t, sendStatus = 200) {
	const { env } = await newDatabase(t, `
		INSERT INTO users (id, email, password_hash, name, role, forwarding_email, created_at)
			VALUES ('user', 'hello@example.com', 'hash', 'Hello', 'admin', 'archive@example.net', 1);
		INSERT INTO domains (id, user_id, hostname, zone_id, status, sending_provider, receiving_provider, created_at)
			VALUES ('domain', 'user', 'example.com', 'manual', 'active', 'resend', 'resend', 1);
		INSERT INTO mailboxes (id, user_id, domain_id, local_part, created_at)
			VALUES ('mailbox', 'user', 'domain', 'hello', 1);
	`);
	const requests = [];
	const stored = [];
	t.mock.method(globalThis, "fetch", async (url, request) => {
		assert.equal(url, "https://api.resend.com/emails");
		requests.push({ body: JSON.parse(request.body), key: request.headers["Idempotency-Key"] });
		return Response.json({ id: "send-id" }, { status: sendStatus });
	});
	const local = {
		...env,
		...enabled,
		CRON_SECRET: "test-only-cron-secret",
		RESEND_API_KEY: "re_test",
		BUCKET: { put: async () => {} },
		INBOUND_QUEUE: { send: async (message) => stored.push(message) },
	};
	const original = rawEmail([
		"From: Sender <sender@example.net>", `To: ${inbox}`, "Subject: Original message",
		"Message-ID: <original@example.net>", "Content-Type: text/plain",
	], "Hello from the original sender.");
	const receive = (raw = original, from = "sender@example.net") => app.intakeProviderMail(local, {
		provider: "resend", from, recipients: [inbox], raw,
	});
	return { local, requests, stored, original, receive };
}

test("Resend forwarding uses the mailbox sender, preserves the original, and stops loops", async (t) => {
	const { local, requests, stored, original, receive } = await forwardingFixture(t);
	await receive();
	await receive();
	assert.equal(stored.length, 2);
	const [first, repeat] = requests;
	assert.equal(first.key, repeat.key);
	assert.equal(first.body.from, inbox);
	assert.deepEqual(first.body.to, ["archive@example.net"]);
	assert.equal(first.body.subject, "Fwd: Original message");
	assert.match(first.body.text, /Hello from the original sender\./);
	assert.deepEqual(Buffer.from(first.body.attachments[0].content, "base64"), Buffer.from(original));
	const headers = first.body.headers;
	const marker = headers[app.MAILFLARE_FORWARDED_HEADER];
	assert.match(marker, /^v2\./);
	assert.equal(await app.isForwardedMarkerValid(local, marker, { ...headers, From: inbox }), true);

	await receive(rawEmail([
		`From: ${inbox}`, `To: ${inbox}`, "Subject: Returned forward", `Message-ID: ${headers["Message-ID"]}`,
		`${app.MAILFLARE_FORWARDED_HEADER}: ${marker}`,
	], "Previously forwarded."), inbox);
	assert.equal(requests.length, 2);
	assert.equal(stored.length, 3);
});

test("a Resend forwarding failure still stores the original message", async (t) => {
	t.mock.method(console, "error", () => {});
	const { receive, stored } = await forwardingFixture(t, 502);
	assert.equal((await receive()).delivered, 1);
	assert.equal(stored.length, 1);
});
