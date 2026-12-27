import type { ReactNode } from "react";

import { cn } from "@/lib/utils/tailwindUtils";

export function DetailRow({
  label,
  valueClassName,
  children,
}: {
  label: string;
  valueClassName?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <span className="text-white/60 font-bold">{label}</span>
      <span className={cn("text-white ml-2 font-sans", valueClassName)}>
        {children}
      </span>
    </div>
  );
}
