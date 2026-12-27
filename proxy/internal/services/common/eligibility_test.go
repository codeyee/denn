package common

import (
	"testing"
	"time"

	"github.com/codeyee/denn-proxy/internal/models"
)

func stringPtr(s string) *string {
	return &s
}

func TestNormalizeSearchCacheKey(t *testing.T) {
	if got := NormalizeSearchCacheKey("  Matrix  "); got != "matrix" {
		t.Fatalf("expected matrix, got %q", got)
	}
}

func TestIsGeneralReleaseEligible(t *testing.T) {
	now := time.Date(2026, 5, 2, 0, 0, 0, 0, time.UTC)

	if IsGeneralReleaseEligible(nil, now) {
		t.Fatal("nil release date must be ineligible")
	}
	if !IsGeneralReleaseEligible(stringPtr("2026-05-03"), now) {
		t.Fatal("one-day future grace window must stay eligible")
	}
	if IsGeneralReleaseEligible(stringPtr("2026-05-05"), now) {
		t.Fatal("future dates outside the grace window must be filtered")
	}
	if IsGeneralReleaseEligible(stringPtr("not-a-date"), now) {
		t.Fatal("malformed dates must fail closed")
	}
}

func TestEligibilityFiltersEveryDiscoveryMediaFamily(t *testing.T) {
	now := time.Date(2026, 5, 2, 0, 0, 0, 0, time.UTC)
	released := stringPtr("2026-05-01")
	future := stringPtr("2026-06-01")

	eligible := FilterEligibleSearchItems([]models.SearchItem{
		{ReleaseDate: released},
		{ReleaseDate: future},
		{ReleaseDate: nil},
	}, now)
	if len(eligible) != 1 || eligible[0].ReleaseDate != released {
		t.Errorf("expected only the released item, got %d", len(eligible))
	}
}

func TestIsValidSeasonContent(t *testing.T) {
	now := time.Date(2026, 5, 2, 0, 0, 0, 0, time.UTC)

	valid := models.Season{
		SeasonNumber:     1,
		NumberOfEpisodes: 2,
		ReleaseDate:      stringPtr("2026-04-01"),
		Episodes: []models.Episode{
			{ReleaseDate: stringPtr("2026-04-01")},
			{ReleaseDate: stringPtr("2026-04-08")},
		},
	}
	if !IsValidSeasonContent(valid, now) {
		t.Fatal("expected season with released episodes to stay visible")
	}

	invalid := models.Season{
		SeasonNumber:     1,
		NumberOfEpisodes: 1,
		ReleaseDate:      stringPtr("2026-04-01"),
		Episodes: []models.Episode{
			{ReleaseDate: nil},
		},
	}
	if IsValidSeasonContent(invalid, now) {
		t.Fatal("single-episode season without a release date must be filtered")
	}
}

func TestIsValidSeasonContentWithoutEpisodeList(t *testing.T) {
	now := time.Date(2026, 5, 2, 0, 0, 0, 0, time.UTC)
	released := stringPtr("2023-01-01")

	tests := []struct {
		name     string
		season   models.Season
		expected bool
	}{
		{"Valid season", models.Season{SeasonNumber: 1, NumberOfEpisodes: 10, ReleaseDate: released}, true},
		{"Season 0", models.Season{SeasonNumber: 0, NumberOfEpisodes: 10, ReleaseDate: released}, false},
		{"No episodes", models.Season{SeasonNumber: 1, NumberOfEpisodes: 0, ReleaseDate: released}, false},
		{"Missing release date", models.Season{SeasonNumber: 1, NumberOfEpisodes: 10}, false},
		{"Future season", models.Season{SeasonNumber: 1, NumberOfEpisodes: 10, ReleaseDate: stringPtr("2099-01-01")}, false},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := IsValidSeasonContent(tt.season, now); got != tt.expected {
				t.Errorf("expected %v, got %v", tt.expected, got)
			}
		})
	}
}
