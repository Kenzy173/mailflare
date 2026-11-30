import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ExternalLink } from "@/components/icons";
import { Button, PageHeader, Panel } from "@/design-system";
import { getHomeBranding } from "../home-server-utils";

const sourceUrl = process.env.NEXT_PUBLIC_MAILFLARE_SOURCE_URL || "https://github.com/Kenzy173/mailflare/tree/self-hosted";

export const metadata: Metadata = { title: "About" };

export default async function AboutPage() {
	const { appName } = await getHomeBranding();
	return (
		<div className="safe-area min-h-dvh bg-canvas">
			<main data-about-page className="mx-auto max-w-lg space-y-5 px-4 py-6 sm:px-6 sm:py-10">
				<Button asChild variant="ghost" className="min-h-11 px-3 text-fg-secondary">
					<Link href="/"><ArrowLeft size={18} aria-hidden="true" /> Back to {appName}</Link>
				</Button>
				<PageHeader title={`About ${appName}`} />
				<Panel asChild className="space-y-4 p-4 sm:p-6">
					<section aria-label="Open-source software">
						<p className="text-sm text-fg-body">This installation is based on Mailflare and is licensed under the GNU Affero General Public License v3.</p>
						<div className="flex flex-wrap gap-2">
							<Button asChild className="min-h-11 px-4">
								<a href={sourceUrl}>View source <ExternalLink size={16} aria-hidden="true" /></a>
							</Button>
							<Button asChild variant="outline" className="min-h-11 px-4">
								<a href="https://www.gnu.org/licenses/agpl-3.0.html">Read the license</a>
							</Button>
						</div>
					</section>
				</Panel>
			</main>
		</div>
	);
}
