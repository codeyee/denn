import { Shimmer } from "@/components/common/state/Shimmer";
export function ListHeaderPlaceholder() {
  return (
    <div className="mb-8">
      <div className="flex items-center gap-3 mb-4">
        {/* Icon placeholder */}
        <Shimmer className="w-8 h-8 bg-white/10 rounded shrink-0" />

        <div className="flex-1 space-y-2">
          {/* Title placeholder */}
          <Shimmer className="h-9 md:h-10 bg-white/15 rounded w-2/3 max-w-md" />

          {/* List type label placeholder */}
          <Shimmer className="h-4 bg-white/10 rounded w-32" />
        </div>
      </div>

      {/* Description placeholder */}
      <div className="space-y-2">
        <Shimmer className="h-5 bg-white/10 rounded w-full max-w-2xl" />
        <Shimmer className="h-5 bg-white/10 rounded w-3/4 max-w-xl" />
      </div>
    </div>
  );
}
