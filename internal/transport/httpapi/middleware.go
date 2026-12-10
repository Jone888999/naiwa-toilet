package httpapi

import (
	"log"
	"net/http"
	"net/url"
	"os"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

const contentSecurityPolicy = "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; " +
	"script-src 'self'; connect-src 'self'; manifest-src 'self'; base-uri 'none'; " +
	"form-action 'self'; frame-ancestors 'none'"

func (s *Server) securityHeaders() gin.HandlerFunc {
	return func(c *gin.Context) {
		h := c.Writer.Header()
		h.Set("X-Content-Type-Options", "nosniff")
		h.Set("X-Frame-Options", "DENY")
		h.Set("Referrer-Policy", "same-origin")
		h.Set("Content-Security-Policy", contentSecurityPolicy)
		c.Next()
	}
}

func devOrigins(dev bool) map[string]bool {
	out := map[string]bool{}
	if !dev {
		return out
	}
	for _, origin := range []string{"http://localhost:5173", "http://127.0.0.1:5173"} {
		out[origin] = true
	}
	for _, origin := range strings.Split(os.Getenv("NAIWA_ALLOWED_ORIGINS"), ",") {
		origin = strings.TrimSpace(origin)
		if origin != "" {
			out[origin] = true
		}
	}
	return out
}

// sameOrigin blocks cross-site mutations. The Vite dev server proxies /api, so
// its Origin (localhost:5173) is explicitly allowed only when -dev is set.
func (s *Server) sameOrigin() gin.HandlerFunc {
	return func(c *gin.Context) {
		switch c.Request.Method {
		case http.MethodGet, http.MethodHead, http.MethodOptions:
			c.Next()
			return
		}
		origin := c.GetHeader("Origin")
		if origin == "" {
			c.Next()
			return
		}
		parsed, err := url.Parse(origin)
		if err == nil && parsed.Host == c.Request.Host {
			c.Next()
			return
		}
		if s.origins[origin] {
			c.Next()
			return
		}
		c.AbortWithStatusJSON(http.StatusForbidden, errorResponse{Error: "跨站请求被奶蛙拦下了"})
	}
}

func (s *Server) accessLog() gin.HandlerFunc {
	return func(c *gin.Context) {
		start := time.Now()
		c.Next()
		if strings.HasPrefix(c.Request.URL.Path, "/api/") {
			log.Printf("%s %s -> %d (%s)", c.Request.Method, c.Request.URL.Path,
				c.Writer.Status(), time.Since(start).Round(time.Millisecond))
		}
	}
}
