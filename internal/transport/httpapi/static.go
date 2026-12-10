package httpapi

import (
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"github.com/gin-gonic/gin"
)

func (s *Server) serveIndex(c *gin.Context) {
	if _, err := os.Stat(s.index); err != nil {
		c.String(http.StatusServiceUnavailable,
			"前端还没有构建。请先在 frontend/ 目录运行 npm install && npm run build。")
		return
	}
	c.Header("Cache-Control", "no-store")
	c.File(s.index)
}

// serveAssetOrApp serves real files from the built front-end and falls back to
// index.html for client-side routes. Requests for missing assets stay 404 so a
// typo never returns HTML with a JavaScript content type.
func (s *Server) serveAssetOrApp(c *gin.Context) {
	path := c.Request.URL.Path
	if path == "/api" || strings.HasPrefix(path, "/api/") {
		c.JSON(http.StatusNotFound, errorResponse{Error: "这个接口还没有通厕所"})
		return
	}
	if c.Request.Method != http.MethodGet && c.Request.Method != http.MethodHead {
		c.JSON(http.StatusMethodNotAllowed, errorResponse{Error: "这个请求方式奶蛙不会"})
		return
	}

	rel := strings.TrimPrefix(path, "/")
	if full, ok := s.staticFile(rel); ok {
		if strings.HasPrefix(rel, "assets/") {
			c.Header("Cache-Control", "public, max-age=31536000, immutable")
		} else {
			c.Header("Cache-Control", "public, max-age=3600")
		}
		c.File(full)
		return
	}
	if filepath.Ext(rel) != "" {
		c.JSON(http.StatusNotFound, errorResponse{Error: "文件不存在"})
		return
	}
	s.serveIndex(c)
}

// staticFile resolves rel inside webDir and refuses traversal outside it.
func (s *Server) staticFile(rel string) (string, bool) {
	if rel == "" {
		return "", false
	}
	clean := filepath.Clean("/" + filepath.FromSlash(rel))
	full := filepath.Join(s.webDir, clean)
	absWeb, err := filepath.Abs(s.webDir)
	if err != nil {
		return "", false
	}
	absFull, err := filepath.Abs(full)
	if err != nil {
		return "", false
	}
	inside, err := filepath.Rel(absWeb, absFull)
	if err != nil || strings.HasPrefix(inside, "..") {
		return "", false
	}
	info, err := os.Stat(absFull)
	if err != nil || info.IsDir() {
		return "", false
	}
	return absFull, true
}
