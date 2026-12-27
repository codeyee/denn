package games

import (
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/codeyee/denn-proxy/internal/clients"
	"github.com/codeyee/denn-proxy/internal/providers/igdb"
	gamesservice "github.com/codeyee/denn-proxy/internal/services/games/service"
	"github.com/codeyee/denn-proxy/internal/testutil"
	"github.com/gin-gonic/gin"
)

func setupTestHandler(client *http.Client) *gin.Engine {
	gin.SetMode(gin.TestMode)
	r := gin.New()

	igdbClient := igdb.NewClient("test-id", "test-secret", clients.NoOpCache{}, clients.WithHTTPClient(client))
	service := gamesservice.NewService(igdbClient)
	handler := NewHandler(service)

	r.GET("/games", handler.Search)
	r.GET("/games/:id", handler.Detail)
	r.GET("/games/trending", handler.Trending)
	r.GET("/games/bulk", handler.Bulk)

	return r
}

func TestSearch(t *testing.T) {
	mockAuthResponse := `{
		"access_token": "test-token",
		"expires_in": 3600,
		"token_type": "bearer"
	}`

	mockSearchResponse := `[
		{
			"id": 123,
			"name": "Test Game",
			"summary": "A test game",
			"cover": {
				"url": "//images.igdb.com/igdb/image/upload/t_thumb/test.jpg"
			},
			"first_release_date": 1672531200
		}
	]`

	client := testutil.ClientFunc(func(req *http.Request) *http.Response {
		if req.URL.String() == igdb.AuthURL {
			return &http.Response{
				StatusCode: 200,
				Body:       io.NopCloser(strings.NewReader(mockAuthResponse)),
				Header:     make(http.Header),
			}
		}

		if strings.Contains(req.URL.String(), "/games") {
			// Verify body contains search query
			bodyBytes, _ := io.ReadAll(req.Body)
			bodyStr := string(bodyBytes)
			if !strings.Contains(bodyStr, `search "test"`) {
				return &http.Response{
					StatusCode: 500,
					Body:       io.NopCloser(strings.NewReader(`[{"status": 500, "title": "Unexpected query"}]`)),
					Header:     make(http.Header),
				}
			}

			return &http.Response{
				StatusCode: 200,
				Body:       io.NopCloser(strings.NewReader(mockSearchResponse)),
				Header:     make(http.Header),
			}
		}

		return &http.Response{
			StatusCode: 500,
			Body:       io.NopCloser(strings.NewReader(`[{"status": 500, "title": "Unexpected URL"}]`)),
			Header:     make(http.Header),
		}
	})

	r := setupTestHandler(client)

	w := httptest.NewRecorder()
	req, _ := http.NewRequest("GET", "/games?q=test", nil)
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Errorf("Expected status 200, got %d. Body: %s", w.Code, w.Body.String())
	}

	var resp map[string]interface{}
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("Failed to decode response: %v", err)
	}

	results, ok := resp["results"].([]interface{})
	if !ok || len(results) != 1 {
		t.Fatalf("Expected 1 result, got %v", results)
	}

	first := results[0].(map[string]interface{})
	if first["title"] != "Test Game" {
		t.Errorf("Expected title 'Test Game', got '%v'", first["title"])
	}
}

func TestDetail(t *testing.T) {
	mockAuthResponse := `{
		"access_token": "test-token",
		"expires_in": 3600,
		"token_type": "bearer"
	}`

	mockDetailResponse := `[
		{
			"id": 123,
			"name": "Test Game",
			"summary": "A test game",
			"cover": {
				"url": "//images.igdb.com/igdb/image/upload/t_thumb/test.jpg"
			},
			"first_release_date": 1672531200
		}
	]`

	client := testutil.ClientFunc(func(req *http.Request) *http.Response {
		if req.URL.String() == igdb.AuthURL {
			return &http.Response{
				StatusCode: 200,
				Body:       io.NopCloser(strings.NewReader(mockAuthResponse)),
				Header:     make(http.Header),
			}
		}

		if strings.Contains(req.URL.String(), "/games") {
			return &http.Response{
				StatusCode: 200,
				Body:       io.NopCloser(strings.NewReader(mockDetailResponse)),
				Header:     make(http.Header),
			}
		}

		return &http.Response{
			StatusCode: 500,
			Body:       io.NopCloser(strings.NewReader(`[{"status": 500, "title": "Unexpected URL"}]`)),
			Header:     make(http.Header),
		}
	})

	r := setupTestHandler(client)

	w := httptest.NewRecorder()
	req, _ := http.NewRequest("GET", "/games/123", nil)
	r.ServeHTTP(w, req)

	if w.Code != http.StatusOK {
		t.Errorf("Expected status 200, got %d. Body: %s", w.Code, w.Body.String())
	}

	var resp map[string]interface{}
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("Failed to decode response: %v", err)
	}

	if resp["id"] != "123" {
		t.Errorf("Expected id '123', got '%v'", resp["id"])
	}

	if resp["title"] != "Test Game" {
		t.Errorf("Expected title 'Test Game', got '%v'", resp["title"])
	}
}
