
import { MovieDetail } from "@/lib/types";
import { normalizeContentPlatforms } from "@/lib/platforms/contentPlatforms";
import { formatReleaseDate } from "@/lib/utils/dateUtils";
import { formatAuthors } from "@/lib/utils/authorUtils";
import { cn } from "@/lib/utils/tailwindUtils";
import { PlatformsDisplay } from "../platforms/PlatformsDisplay";
import { DetailRow } from "../components/DetailRow";
import { ImdbLink } from "../components/ImdbLink";

interface MovieDetailContentProps {
  movie: MovieDetail;
}

export function MovieDetailContent({ movie }: MovieDetailContentProps) {
  const releaseDate = formatReleaseDate(movie.release_date);

  const normalizedPlatforms = normalizeContentPlatforms(movie.platforms);
  const hasPlatforms = normalizedPlatforms.length > 0;

  return (
    <div className="layout-content mt-8">
      <h2 className="text-2xl font-bold text-white mb-6">About</h2>

      {/* About layout */}
      <div className={cn("grid grid-cols-1 gap-8", hasPlatforms && "lg:grid-cols-3")}>
        {/* Left column - Description */}
        <div className={cn(hasPlatforms && "lg:col-span-2")}>
          {movie.tagline && (
            <p className="text-white/80 italic mb-4 font-sans">&quot;{movie.tagline}&quot;</p>
          )}
          {movie.description && (
            <p className="text-gray-300 mb-6 leading-relaxed font-sans">{movie.description}</p>
          )}

          <div className="space-y-2">
            {releaseDate && (
              <DetailRow label="Release Date:">{releaseDate}</DetailRow>
            )}
            {movie.duration_minutes && (
              <DetailRow label="Duration:">{movie.duration_minutes} minutes</DetailRow>
            )}
            {movie.status && movie.status.toLowerCase() !== "released" && (
              <DetailRow label="Status:">{movie.status}</DetailRow>
            )}
            {movie.authors && movie.authors.length > 0 && (
              <DetailRow label="Production:">{formatAuthors(movie.authors)}</DetailRow>
            )}
          </div>

          {movie.imdb_id && (
            <ImdbLink imdbId={movie.imdb_id} />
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
