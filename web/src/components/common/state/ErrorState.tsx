import { getErrorMessage } from "@/lib/utils/typeGuards";

interface ErrorStateProps {
  error?: unknown;
  title?: string;
}

export function ErrorState({
  error,
  title = "Error loading data",
}: ErrorStateProps) {
  if (!error) {
    return null;
  }

  return (
    <div>
      <div className="py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <p className="text-red-400 text-xl mb-4">{title}</p>
            <p className="text-gray-400 mb-2">
              Error: {getErrorMessage(error)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
