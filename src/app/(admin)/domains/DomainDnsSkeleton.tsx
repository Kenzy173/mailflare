import { Skeleton } from "@/design-system";

export default function DomainDnsSkeleton() {
	return (
		<div className="space-y-3">
			<Skeleton className="h-4 w-28" />
			<div className="divide-y divide-line-subtle rounded-lg border border-line-subtle bg-surface">
				{Array.from({ length: 3 }, (_, index) => (
					<div key={index} className="space-y-2 p-3">
						<Skeleton className="h-4 w-24" />
						<Skeleton className="h-3 w-1/2" />
					</div>
				))}
			</div>
		</div>
	);
}
