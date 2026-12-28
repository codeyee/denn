package common

import (
	"fmt"
	"net/http"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"
)

const (
	defaultCountry = "US"
	DefaultPage    = 1
	DefaultLimit   = 20
	MaxLimit       = 50
)

func GetCountryFromHeader(c *gin.Context) string {
	if country := c.GetHeader("X-User-Country"); country != "" {
		return country
	}
	return defaultCountry
}

func ParsePagination(c *gin.Context) (int, int) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	if page < 1 {
		page = DefaultPage
	}

	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "20"))
	if limit < 1 {
		limit = DefaultLimit
	}
	if limit > MaxLimit {
		limit = MaxLimit
	}

	return page, limit
}

func ParseIDs(s string) ([]int, error) {
	parts := strings.Split(s, ",")
	ids := make([]int, 0, len(parts))

	for _, p := range parts {
		p = strings.TrimSpace(p)

		if p == "" {
			continue
		}

		id, err := strconv.Atoi(p)

		if err != nil {
			return nil, err
		}

		ids = append(ids, id)
	}

	return ids, nil
}

// ParseBulkIDs reads the "ids" query parameter. When it is missing, malformed or
// too long it writes the error response and returns false.
func ParseBulkIDs(c *gin.Context, maxIDs int) ([]int, bool) {
	idsParam := c.Query("ids")

	if idsParam == "" {
		RespondError(c, http.StatusBadRequest, CodeMissingParameter, "ids parameter is required")
		return nil, false
	}

	ids, err := ParseIDs(idsParam)

	if err != nil {
		RespondError(c, http.StatusBadRequest, CodeInvalidParameter, "invalid ids format, expected comma-separated integers")
		return nil, false
	}

	if len(ids) == 0 {
		RespondError(c, http.StatusBadRequest, CodeMissingParameter, "at least one id is required")
		return nil, false
	}

	if len(ids) > maxIDs {
		RespondError(c, http.StatusBadRequest, CodeLimitExceeded, fmt.Sprintf("maximum %d ids allowed per request", maxIDs))
		return nil, false
	}

	return ids, true
}

func ParseStringIDs(s string) []string {
	parts := strings.Split(s, ",")
	ids := make([]string, 0, len(parts))

	for _, p := range parts {
		p = strings.TrimSpace(p)
		if p != "" {
			ids = append(ids, p)
		}
	}

	return ids
}
