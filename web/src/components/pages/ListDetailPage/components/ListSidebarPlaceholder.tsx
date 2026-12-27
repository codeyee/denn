import { Shimmer } from "@/components/common/state/Shimmer";
export function ListSidebarPlaceholder() {
  return (
    <div className="w-full md:w-80 lg:w-96 shrink-0 space-y-6 order-1 md:order-2 md:sticky md:top-24 md:self-start md:max-h-[calc(100vh-8rem)] md:overflow-y-auto">
      {/* List Actions Card */}
      <div className="bg-white/5 rounded-2xl p-6 border border-white/10">
        <Shimmer className="h-6 bg-white/15 rounded w-32 mb-4" />
        <div className="space-y-3">
          <Shimmer className="h-11 bg-white/10 rounded-lg" />
          <Shimmer className="h-11 bg-white/10 rounded-lg" />
          <Shimmer className="h-11 bg-white/10 rounded-lg" />
        </div>
      </div>

      {/* List Stats Card */}
      <div className="bg-white/5 rounded-2xl p-6 border border-white/10">
        <Shimmer className="h-6 bg-white/15 rounded w-20 mb-4" />
        <div className="space-y-4">
          {/* Total Items */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shimmer className="w-4 h-4 bg-white/10 rounded" />
              <Shimmer className="h-4 bg-white/10 rounded w-24" />
            </div>
            <Shimmer className="h-6 bg-white/15 rounded w-12" />
          </div>

          {/* Completed */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shimmer className="w-4 h-4 bg-white/10 rounded" />
              <Shimmer className="h-4 bg-white/10 rounded w-24" />
            </div>
            <Shimmer className="h-6 bg-white/15 rounded w-12" />
          </div>

          {/* Pending */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shimmer className="w-4 h-4 bg-white/10 rounded" />
              <Shimmer className="h-4 bg-white/10 rounded w-24" />
            </div>
            <Shimmer className="h-6 bg-white/15 rounded w-12" />
          </div>

          {/* Completion Rate */}
          <div className="pt-3 border-t border-white/10">
            <div className="flex items-center justify-between text-sm mb-2">
              <Shimmer className="h-4 bg-white/10 rounded w-32" />
              <Shimmer className="h-4 bg-white/15 rounded w-12" />
            </div>
            <Shimmer className="w-full bg-white/10 rounded-full h-2" />
          </div>
        </div>
      </div>

      {/* List Controls Card */}
      <div className="bg-white/5 rounded-2xl p-6 border border-white/10">
        <Shimmer className="h-6 bg-white/15 rounded w-32 mb-4" />
        <div className="space-y-4">
          {/* Grouping Section */}
          <div className="space-y-2">
            <Shimmer className="h-4 bg-white/10 rounded w-20 mb-2" />
            <div className="space-y-2">
              <div>
                <Shimmer className="h-3 bg-white/10 rounded w-16 mb-1" />
                <Shimmer className="h-10 bg-white/10 rounded" />
              </div>
            </div>
          </div>

          {/* Sorting Section */}
          <div className="space-y-2">
            <Shimmer className="h-4 bg-white/10 rounded w-20 mb-2" />
            <div>
              <Shimmer className="h-3 bg-white/10 rounded w-16 mb-1" />
              <Shimmer className="h-10 bg-white/10 rounded" />
            </div>
          </div>
        </div>
      </div>

      {/* List Info Card */}
      <div className="bg-white/5 rounded-2xl p-6 border border-white/10">
        <Shimmer className="h-6 bg-white/15 rounded w-16 mb-4" />
        <div className="space-y-3 text-sm">
          {/* Owner */}
          <div className="flex items-start gap-2">
            <Shimmer className="w-4 h-4 bg-white/10 rounded mt-0.5 shrink-0" />
            <div className="flex-1 space-y-1">
              <Shimmer className="h-3 bg-white/10 rounded w-12" />
              <Shimmer className="h-4 bg-white/15 rounded w-32" />
            </div>
          </div>

          {/* Created */}
          <div className="flex items-start gap-2">
            <Shimmer className="w-4 h-4 bg-white/10 rounded mt-0.5 shrink-0" />
            <div className="flex-1 space-y-1">
              <Shimmer className="h-3 bg-white/10 rounded w-16" />
              <Shimmer className="h-4 bg-white/15 rounded w-28" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
