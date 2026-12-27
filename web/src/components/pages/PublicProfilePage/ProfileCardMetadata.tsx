export const PROFILE_CONTENT_GRID_CLASS =
  "grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6";

export function ProfileCardMetadata({
  attribution,
  date,
}: {
  attribution: string;
  date: string;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      {attribution ? <div className="line-clamp-2">{attribution}</div> : null}
      <div>{date}</div>
    </div>
  );
}
