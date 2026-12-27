import type { MouseEvent } from "react";
import { CheckCircle, Circle } from "lucide-react";

import { Button } from "@/components/common/ui/Button";

export function ToggleListStatusButton({
  completed,
  onClick,
}: {
  completed: boolean;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <Button
      size="sm"
      onClick={onClick}
      title={
        completed ? "Mark pending in this list" : "Mark completed in this list"
      }
      className={`flex-1 cursor-pointer font-semibold transition-colors ${
        completed
          ? "bg-white/10 hover:bg-white/20 text-white border border-white/20"
          : "bg-green-600 hover:bg-green-700 text-white"
      }`}
    >
      {completed ? (
        <>
          <Circle className="w-4 h-4 mr-2" />
          <span className="text-xs">List: pending</span>
        </>
      ) : (
        <>
          <CheckCircle className="w-4 h-4 mr-2" />
          <span className="text-xs">List: complete</span>
        </>
      )}
    </Button>
  );
}
