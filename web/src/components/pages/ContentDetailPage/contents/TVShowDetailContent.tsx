
import { TVShowDetail } from "@/lib/types";
import { normalizeContentPlatforms } from "@/lib/platforms/contentPlatforms";
import { formatReleaseDate } from "@/lib/utils/dateUtils";
import { formatAuthors } from "@/lib/utils/authorUtils";
import { cn } from "@/lib/utils/tailwindUtils";
import { PlatformsDisplay } from "../platforms/PlatformsDisplay";
import { DetailRow } from "../components/DetailRow";
import { ImdbLink } from "../components/ImdbLink";

interface TVShowDetailContentProps {
  tvShow: TVShowDetail;
}

export function TVShowDetailContent({
  tvShow,
}: TVShowDetailContentProps) {
  const status =
    tvShow.status === "Returning Series" ? "Currently in emission" : "Ended";
  const releaseDate = formatReleaseDate(tvShow.release_date);

  const normalizedPlatforms = normalizeContentPlatforms(tvShow.platforms);
  const hasPlatforms = normalizedPlatforms.length > 0;

  return (
    <div className="layout-content mt-8">
      <h2 className="text-2xl font-bold text-white mb-6">About</h2>

      {/* About layout */}
      <div className={cn("grid grid-cols-1 gap-8", hasPlatforms && "lg:grid-cols-3")}>
        {/* Left column - Description */}
        <div className={cn(hasPlatforms && "lg:col-span-2")}>
          {tvShow.tagline && (
            <p className="text-white/80 italic mb-4 font-sans">
              &quot;{tvShow.tagline}&quot;
            </p>
          )}
          {tvShow.description && (
            <p className="text-gray-300 mb-6 leading-relaxed font-sans">
              {tvShow.description}
            </p>
          )}

          <div className="space-y-2">
            {releaseDate && (
              <DetailRow label="Release Date:">{releaseDate}</DetailRow>
            )}
            {status && status !== "Ended" && (
              <DetailRow label="Status:">{status}</DetailRow>
            )}
            {tvShow.number_of_seasons !== undefined && (
              <DetailRow label="Seasons:">{tvShow.number_of_seasons}</DetailRow>
            )}
            {tvShow.number_of_episodes !== undefined && (
              <DetailRow label="Episodes:">{tvShow.number_of_episodes}</DetailRow>
            )}
            {tvShow.authors && tvShow.authors.length > 0 && (
              <DetailRow label="Production:">{formatAuthors(tvShow.authors)}</DetailRow>
            )}
          </div>

          {tvShow.imdb_id && (
            <ImdbLink imdbId={tvShow.imdb_id} />
          )}
        </div>

        {hasPlatforms && (
          <div className="lg:col-span-1">
            <PlatformsDisplay platforms={normalizedPlatforms} />
          </div>
        )}
      </div>
    </div>
  );
}
