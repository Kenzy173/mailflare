import { cn } from "@/lib/utils";
import type { PageHeaderProps, PanelSectionProps, SectionHeadingProps } from "./types";

/**
 * Page title (`h1`) with an optional description.
 *
 * @example
 * <PageHeader title={t("activity.title")} description={t("activity.description")} />
 */
export function PageHeader({ title, description, actions, className }: PageHeaderProps) {
	return (
		<header data-ui="page-header" className={cn("flex flex-wrap items-start justify-between gap-3", className)}>
			<div className="min-w-0">
				<h1 className="text-2xl font-medium text-fg md:text-3xl">{title}</h1>
				{description && <p className="mt-1 max-w-2xl text-sm text-fg-muted">{description}</p>}
			</div>
			{actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
		</header>
	);
}

/**
 * Section heading with an optional description. `level={2}` is a page section, `level={3}` a group inside a panel.
 *
 * @example
 * <SectionHeading title="Experience" description="How the inbox looks." />
 */
export function SectionHeading({ title, description, level = 2, className }: SectionHeadingProps) {
	const Heading = level === 2 ? "h2" : "h3";
	return (
		<div className={className}>
			<Heading className={cn(level === 2 ? "text-xl" : "text-base", "font-semibold text-fg")}>{title}</Heading>
			{description && <p className="mt-1 text-sm text-fg-muted">{description}</p>}
		</div>
	);
}

/**
 * One titled group inside a divided Panel.
 *
 * @example
 * <PanelSection title="Appearance" description="Theme."><AppearanceSettings /></PanelSection>
 */
export function PanelSection({ title, description, children, className, id }: PanelSectionProps) {
	return (
		<div id={id} className={cn("py-6 first:pt-0 last:pb-0", className)}>
			<SectionHeading level={3} title={title} description={description} className="mb-4" />
			{children}
		</div>
	);
}
