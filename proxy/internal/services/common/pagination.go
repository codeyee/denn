package common

import "github.com/codeyee/denn-proxy/internal/models"

// PaginateSearchItems returns one page of items and the total number of pages.
// A page past the end is an empty slice, not nil, so it encodes as [].
func PaginateSearchItems(items []models.SearchItem, page, limit int) ([]models.SearchItem, int) {
	total := len(items)
	totalPages := 0
	if limit > 0 {
		totalPages = (total + limit - 1) / limit
	}

	offset := (page - 1) * limit
	if offset >= total {
		return []models.SearchItem{}, totalPages
	}
	return items[offset:min(offset+limit, total)], totalPages
}
