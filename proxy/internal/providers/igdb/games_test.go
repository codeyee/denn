package igdb

import (
	"context"
	"encoding/json"
	"io"
	"net/http"
	"strings"
	"testing"

	"github.com/codeyee/denn-proxy/internal/clients"
	"github.com/codeyee/denn-proxy/internal/testutil"
)

func TestGetGameTimeToBeats(t *testing.T) {
	mockTimes := []map[string]interface{}{{
		"game_id":    123,
		"hastily":    3600,
		"normally":   7200,
		"completely": 10800,
		"count":      10,
	}}
	var sent *http.Request
	transport := testutil.RoundTripFunc(func(req *http.Request) (*http.Response, error) {
		sent = req
		return testutil.JSONResponse(http.StatusOK, mockTimes), nil
	})

	baseClient := clients.NewBaseClient(BaseURL, clients.WithHTTPClient(testutil.HTTPClient(transport)))
	c := &Client{
		CachedClient: clients.NewCachedClient(baseClient, testutil.NewMemoryCache(), clients.CacheConfig{}),
		token:        "test-token",
	}

	resp, err := c.GetGameTimeToBeats(context.Background(), []int{123})
	if err != nil {
		t.Fatalf("GetGameTimeToBeats failed: %v", err)
	}

	body, err := io.ReadAll(sent.Body)
	if err != nil {
		t.Fatalf("read request body: %v", err)
	}
	requestBody := string(body)
	if !strings.Contains(requestBody, "game_id = (123)") {
		t.Errorf("request did not target game 123: %s", requestBody)
	}
	if !strings.Contains(requestBody, "fields game_id,hastily,normally,completely,count") {
		t.Errorf("request fields were incomplete: %s", requestBody)
	}
	if strings.Contains(requestBody, "updated_at") {
		t.Errorf("request included unsupported updated_at field: %s", requestBody)
	}

	var times []map[string]interface{}
	if err := json.Unmarshal(resp.Data, &times); err != nil {
		t.Fatalf("decode time response: %v", err)
	}
	if times[0]["game_id"].(float64) != 123 {
		t.Errorf("expected game_id 123, got %v", times[0]["game_id"])
	}
}

func TestProviderError(t *testing.T) {
	transport := testutil.RoundTripFunc(func(*http.Request) (*http.Response, error) {
		return nil, io.EOF // Simulate network error
	})

	// Disable retries: this test asserts that a transport error surfaces; the
	// retry loop would otherwise turn it into ~15s of exponential sleeps.
	baseClient := clients.NewBaseClient(BaseURL,
		clients.WithHTTPClient(testutil.HTTPClient(transport)),
		clients.WithNoRetry(),
	)
	cache := testutil.NewMemoryCache()

	c := &Client{
		CachedClient: clients.NewCachedClient(baseClient, cache, clients.CacheConfig{}),
		cache:        cache,
		token:        "test-token",
	}

	_, err := c.SearchGames(context.Background(), "Fail", 10, 0)
	if err == nil {
		t.Error("expected error, got nil")
	}
}
