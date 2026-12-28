package models

type ImageType string
type ImageSize string
type ContentType string
type AuthorType string
type AlbumType string

const (
	ImageTypePoster  ImageType = "poster"
	ImageTypeGallery ImageType = "gallery"

	ImageSizeStandard ImageSize = "standard"
	ImageSizeOriginal ImageSize = "original"

	ContentTypeMovie  ContentType = "movie"
	ContentTypeTVShow ContentType = "tv_show"
	ContentTypeGame   ContentType = "game"
	ContentTypeAlbum  ContentType = "album"
	ContentTypeBook   ContentType = "book"
	ContentTypeSeason ContentType = "season"

	AuthorTypeArtist    AuthorType = "artist"
	AuthorTypeDeveloper AuthorType = "developer"
	AuthorTypeAuthor    AuthorType = "author"
	AuthorTypeProducer  AuthorType = "producer"

	AlbumTypeAlbum  AlbumType = "album"
	AlbumTypeEP     AlbumType = "ep"
	AlbumTypeSingle AlbumType = "single"

	DefaultImagesSize = 10
)
