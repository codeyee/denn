import React from "react";

export function VerticalList({ children }: { children: React.ReactNode }) {
  return <div className="space-y-3">{children}</div>;
}
