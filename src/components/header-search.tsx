"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Search } from "@/components/icons";
import { Button, Input } from "@/design-system";
import type { HeaderSearchProps } from "./header-search-types";

// The header search shared by every layout. On phones it is an icon beside the menu button
// until tapped, then covers the header at full width; the wrapper still fills the row so
// whatever follows it stays pushed to the right.
export function HeaderSearch({ value, onChange, label, placeholder, onSubmit, trailing, inputProps, mobileEnd }: HeaderSearchProps) {
	const [expanded, setExpanded] = useState(false);
	const inputRef = useRef<HTMLInputElement>(null);

	useEffect(() => {
		if (expanded) inputRef.current?.focus();
	}, [expanded]);

	return (
		<div className={clsx("flex min-w-0 flex-1 items-center", !expanded && "max-md:min-w-11", mobileEnd && !expanded && "max-md:justify-end")}>
			<Button
				type="button"
				size="icon"
				variant="ghost"
				onClick={() => setExpanded(true)}
				aria-label={label}
				className={clsx("flex h-11 w-11 shrink-0 items-center justify-center rounded-full md:hidden", value ? "bg-accent-tint text-accent-strong" : "text-fg-secondary", expanded && "hidden")}
			>
				<Search className="h-5 w-5" />
			</Button>
			<form
				role="search"
				onSubmit={(event) => { event.preventDefault(); onSubmit?.(); }}
				onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setExpanded(false); }}
				onKeyDown={(event) => { if (event.key === "Escape" && expanded) setExpanded(false); }}
				className={clsx("h-12 min-w-0 flex-1 items-center gap-2.5 rounded-full bg-accent-surface px-4 text-fg-secondary focus-within:ring-2 focus-within:ring-focus transition-all md:flex", expanded ? "flex max-md:fixed max-md:inset-x-2 max-md:top-[calc(env(safe-area-inset-top)+0.5rem)] max-md:z-[60] max-md:shadow-md" : "max-md:hidden")}
			>
				<Search className="h-5 w-5 shrink-0" />
				<Input
					ref={inputRef}
					{...inputProps}
					value={value}
					onChange={(event) => onChange(event.target.value)}
					aria-label={label}
					placeholder={placeholder ?? label}
					className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-neutral-800 outline-none! shadow-none! border-none! placeholder:text-neutral-500"
				/>
				{trailing}
			</form>
		</div>
	);
}
