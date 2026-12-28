import { Shimmer } from "@/components/common/state/Shimmer";
export function ItemsHeaderPlaceholder() {
  return (
    <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
      <div className="flex items-center gap-3 flex-wrap">
        {/* "Items" title placeholder */}
        <Shimmer className="h-8 bg-white/15 rounded w-24" />

        {/* Item count placeholder */}
        <Shimmer className="h-4 bg-white/10 rounded w-16" />

        {/* Pagination controls placeholder */}
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1 bg-white/5 rounded-lg p-1">
            <Shimmer className="h-7 w-16 bg-white/10 rounded" />
            <Shimmer className="h-7 w-16 bg-white/10 rounded" />
          </div>
        </div>
      </div>

      {/* View Toggle placeholder */}
      <div className="flex items-center gap-1 bg-white/5 rounded-lg p-1">
        <Shimmer className="h-8 w-20 bg-white/10 rounded" />
        <Shimmer className="h-8 w-20 bg-white/10 rounded" />
      </div>
    </div>
  );
}
