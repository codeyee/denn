package openlibrary

import (
	"context"
	"net/http"
	"net/url"
	"testing"

	"github.com/codeyee/denn-proxy/internal/clients"
	"github.com/codeyee/denn-proxy/internal/testutil"
)

func TestGetBook(t *testing.T) {
	mockResponse := map[string]interface{}{
		"numFound": 1,
		"docs": []map[string]interface{}{
			{"key": "/works/OL123W", "title": "Test Book"},
		},
	}
	var sent *http.Request
	transport := testutil.RoundTripFunc(func(req *http.Request) (*http.Response, error) {
		sent = req
		return testutil.JSONResponse(http.StatusOK, mockResponse), nil
	})

	client := NewClient(testutil.NewMemoryCache(), clients.WithHTTPClient(testutil.HTTPClient(transport)))

	resp, err := client.GetBook(context.Background(), "OL123W")
	if err != nil {
		t.Fatalf("GetBook failed: %v", err)
	}

	if resp.StatusCode != http.StatusOK {
		t.Errorf("Expected status 200, got %d", resp.StatusCode)
	}
	if got := sent.URL.Query().Get("q"); got != "key:/works/OL123W" {
		t.Errorf("Expected work key query, got %q", got)
	}
}

func TestBookPagesAskForTheRightOffset(t *testing.T) {
	var sent url.Values
	transport := testutil.RoundTripFunc(func(req *http.Request) (*http.Response, error) {
		sent = req.URL.Query()
		return testutil.JSONResponse(http.StatusOK, map[string]any{"docs": []any{}}), nil
	})
	client := NewClient(testutil.NewMemoryCache(), clients.WithHTTPClient(testutil.HTTPClient(transport)))

	check := func(name string, want map[string]string) {
		t.Helper()
		for key, value := range want {
			if got := sent.Get(key); got != value {
				t.Errorf("%s: %s = %q, want %q", name, key, got, value)
			}
		}
	}

	if _, err := client.SearchBooks(context.Background(), "dune", 3, 20); err != nil {
		t.Fatalf("SearchBooks failed: %v", err)
	}
	check("search", map[string]string{"q": "dune", "limit": "20", "offset": "40"})

	if _, err := client.GetRecentBooks(context.Background(), 2, 20); err != nil {
		t.Fatalf("GetRecentBooks failed: %v", err)
	}
	check("recent", map[string]string{"sort": "new", "limit": "20", "offset": "20"})
}
