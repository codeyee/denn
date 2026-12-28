export function ImdbLink({ imdbId }: { imdbId: string }) {
  return (
    <div className="mt-6 flex flex-row gap-2">
      <a
        href={`https://www.imdb.com/title/${imdbId}`}
        target="_blank"
        rel="noopener noreferrer"
        className="flex flex-row gap-2 hover:opacity-80 transition-opacity cursor-pointer"
      >
        <img
          src="/images/logos/imdb.svg"
          alt="IMDb"
          width={28}
          height={28}
          className="h-7 w-auto"
        />
      </a>
    </div>
  );
}
