import {
  MovieDetail,
  TVShowDetail,
  TVSeasonDetail,
  AlbumDetail,
  GameDetail,
  BookDetail,
  ContentItem,
  ContentType,
  Rating,
  User
} from "@/lib/types";
import { formatReleaseDate } from "@/lib/utils/dateUtils";
import { MovieDetailContent } from "../contents/MovieDetailContent";
import { TVShowDetailContent } from "../contents/TVShowDetailContent";
import { SeasonDetailContent } from "../contents/SeasonDetailContent";
import { GameDetailContent } from "../contents/GameDetailContent";
import { BookDetailContent } from "../contents/BookDetailContent";
import { DetailRow } from "./DetailRow";

interface AboutSectionProps {
  detailData: MovieDetail | TVShowDetail | TVSeasonDetail | AlbumDetail | GameDetail | BookDetail | null;
  contentItem: ContentItem;
  userRating: Rating | null;
  user: User | null;
  isRatingLoading: boolean;
  onEditRating: () => void;
  onDeleteRating: () => void;
  allowAdultContent: boolean;
}

export function AboutSection({
  detailData,
  contentItem,
  userRating,
  user,
  isRatingLoading,
  onEditRating,
  onDeleteRating,
  allowAdultContent,
}: AboutSectionProps) {
  if (!detailData) {
    return (
      <div className="layout-content mt-8">
        <div className="mb-10">
          <h2 className="text-2xl font-bold text-white mb-6">Content Details</h2>
          <p className="text-gray-400">Detailed information not available.</p>
        </div>
      </div>
    );
  }

  const contentType = contentItem.content_type;

  if (contentType === ContentType.MOVIE) {
    return <MovieDetailContent movie={detailData as MovieDetail} />;
  }

  if (contentType === ContentType.TV_SHOW) {
    return <TVShowDetailContent tvShow={detailData as TVShowDetail} />;
  }

  if (contentType === ContentType.SEASON) {
    return (
      <SeasonDetailContent
        season={detailData as TVSeasonDetail}
        contentItem={contentItem}
        userRating={userRating}
        onEditRating={onEditRating}
        onDeleteRating={onDeleteRating}
        isRatingLoading={isRatingLoading}
        user={user}
        allowAdultContent={allowAdultContent}
      />
    );
  }

  if (contentType === ContentType.ALBUM) {
    const album = detailData as AlbumDetail;
    const releaseDate = formatReleaseDate(album.release_date);
    return (
      <div className="layout-content mt-8">
        <div className="mb-10">
          <h2 className="text-2xl font-bold text-white mb-6">About</h2>
          <div className="mt-6 space-y-2">
            {releaseDate && (
              <DetailRow label="Release Date:">{releaseDate}</DetailRow>
            )}
            {album.album_type && (
              <DetailRow label="Type:" valueClassName="capitalize">{album.album_type}</DetailRow>
            )}
            {album.total_tracks !== undefined && (
              <DetailRow label="Tracks:">{album.total_tracks}</DetailRow>
            )}
            {album.duration_minutes !== undefined && album.duration_minutes !== null && (
              <DetailRow label="Duration:">{Math.floor(album.duration_minutes)} minutes</DetailRow>
            )}
          </div>
          {album.external_url && (
            <div className="mt-6">
              <a
                href={album.external_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 hover:opacity-80 transition-opacity cursor-pointer"
              >
                <img
                  src="/images/logos/spotify.svg"
                  alt="Spotify"
                  width={28}
                  height={28}
                  className="h-7 w-auto"
                />
              </a>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (contentType === ContentType.GAME) {
    return <GameDetailContent game={detailData as GameDetail} />;
  }

  if (contentType === ContentType.BOOK) {
    return <BookDetailContent book={detailData as BookDetail} />;
  }

  return (
    <div className="layout-content mt-8">
      <div className="mb-10">
        <h2 className="text-2xl font-bold text-white mb-6">Content Details</h2>
        <p className="text-gray-400">Content type not supported.</p>
      </div>
    </div>
  );
}
