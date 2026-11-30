const sourceUrl = process.env.NEXT_PUBLIC_MAILFLARE_SOURCE_URL || "https://github.com/Kenzy173/mailflare/tree/self-hosted";

export function SourceCodeLink({ className }: { className?: string }) {
	return <a href={sourceUrl} className={className}>Source code</a>;
}
