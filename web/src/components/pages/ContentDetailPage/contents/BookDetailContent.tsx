
import { BookDetail } from "@/lib/types";
import { formatReleaseDate } from "@/lib/utils/dateUtils";
import { formatAuthors } from "@/lib/utils/authorUtils";
import { DetailRow } from "../components/DetailRow";

interface BookDetailContentProps {
  book: BookDetail;
}

export function BookDetailContent({ book }: BookDetailContentProps) {
  const releaseDate = formatReleaseDate(book.release_date);
  return (
    <>
      <div className="layout-content mt-8">
        <div className="mb-10">
          <h2 className="text-2xl font-bold text-white mb-6">About</h2>
          {book.description && (
            <p className="text-gray-300 mb-4 leading-relaxed font-sans">&quot;{book.description}...&quot;</p>
          )}

          <div className="mt-6 space-y-2">
              {book.authors && book.authors.length > 0 && (
                <DetailRow label="Authors:">{formatAuthors(book.authors)}</DetailRow>
              )}
              {releaseDate && (
                <DetailRow label="Release Date:">{releaseDate}</DetailRow>
              )}
              {book.pages !== undefined && (
                <DetailRow label="Pages:">{book.pages}</DetailRow>
              )}
          </div>
        </div>
      </div>
    </>
  );
}
