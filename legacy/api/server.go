//go:build legacy

package api

import (
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"net/url"
	"path/filepath"
	"strings"
	"time"

	"naiwa/internal/campus"
	"naiwa/internal/game"
	"naiwa/internal/model"
	"naiwa/internal/store"
)

type Server struct {
	store    *store.Store
	sessions *sessionStore
	webDir   string
	started  time.Time
	mux      *http.ServeMux
}

func New(st *store.Store, webDir string) *Server {
	s := &Server{
		store:    st,
		sessions: newSessionStore(),
		webDir:   webDir,
		started:  time.Now(),
		mux:      http.NewServeMux(),
	}
	s.routes()
	return s
}

func (s *Server) Handler() http.Handler {
	var handler http.Handler = s.mux
	handler = securityHeaders(handler)
	handler = s.sameOrigin(handler)
	handler = recoverer(handler)
	handler = logRequests(handler)
	return handler
}

func (s *Server) routes() {
	s.mux.HandleFunc("GET /api/health", s.handleHealth)
	s.mux.HandleFunc("GET /api/session", s.handleSession)
	s.mux.HandleFunc("POST /api/auth/register", s.handleRegister)
	s.mux.HandleFunc("POST /api/auth/login", s.handleLogin)
	s.mux.HandleFunc("POST /api/auth/guest", s.handleGuest)
	s.mux.HandleFunc("POST /api/auth/logout", s.handleLogout)

	s.mux.HandleFunc("GET /api/me", s.handleMe)
	s.mux.HandleFunc("PATCH /api/me", s.handleUpdateMe)
	s.mux.HandleFunc("PATCH /api/me/avatar", s.handleAvatar)
	s.mux.HandleFunc("POST /api/checkins", s.handleCheckin)
	s.mux.HandleFunc("POST /api/favorites", s.handleFavoriteToggle)
	s.mux.HandleFunc("POST /api/reviews/{id}/like", s.handleReviewLike)
	s.mux.HandleFunc("POST /api/tasks/{id}/claim", s.handleTaskClaim)
	s.mux.HandleFunc("POST /api/navigation", s.handleNavigation)
	s.mux.HandleFunc("POST /api/share", s.handleShare)
	s.mux.HandleFunc("POST /api/rewards/{id}/claim", s.handleRewardClaim)
	s.mux.HandleFunc("POST /api/pet/care", s.handlePetCare)
	s.mux.HandleFunc("POST /api/pet/shop", s.handlePetShop)
	s.mux.HandleFunc("PATCH /api/pet", s.handlePetRename)
	s.mux.HandleFunc("POST /api/posts", s.handlePostCreate)
	s.mux.HandleFunc("POST /api/posts/{id}/like", s.handlePostLike)
	s.mux.HandleFunc("GET /api/toilets", s.handleToilets)
	s.mux.HandleFunc("GET /api/zodiacs", s.handleZodiacs)
	s.mountTeamRoutes()
	s.mux.HandleFunc("/api/", func(w http.ResponseWriter, r *http.Request) {
		writeError(w, http.StatusNotFound, "这个接口还没有通厕所")
	})

	s.mux.HandleFunc("/", s.handleStatic)
}

// mountTeamRoutes is the intentionally empty seam for the other two modules.
// Keep the shared auth/store/routes intact and add handlers from the teammate
// package here, for example:
//
//	s.mux.HandleFunc("GET /api/facilities/{id}/floors", s.handleFloors)
//	s.mux.HandleFunc("POST /api/help", s.handleHelpCreate)
//	s.mux.HandleFunc("POST /api/posts/{id}/comments", s.handleCommentCreate)
//
// The matching front-end slots are home-extra / profile-extra / map-extra.
func (s *Server) mountTeamRoutes() {}

func (s *Server) handleStatic(w http.ResponseWriter, r *http.Request) {
	if strings.HasPrefix(r.URL.Path, "/api/") {
		writeError(w, http.StatusNotFound, "不存在的接口")
		return
	}
	if r.URL.Path == "/" {
		w.Header().Set("Cache-Control", "no-store")
		http.ServeFile(w, r, filepath.Join(s.webDir, "index.html"))
		return
	}
	if strings.HasPrefix(r.URL.Path, "/assets/") {
		w.Header().Set("Cache-Control", "public, max-age=3600")
	}
	http.FileServer(http.Dir(s.webDir)).ServeHTTP(w, r)
}

func (s *Server) handleHealth(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{
		"ok": true, "version": Version, "uptime": time.Since(s.started).Round(time.Second).String(),
	})
}

func (s *Server) handleToilets(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{"toilets": campus.Toilets, "disclaimer": campus.Note})
}

func (s *Server) handleZodiacs(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{"zodiacs": game.AllZodiacs()})
}

func (s *Server) requireUser(w http.ResponseWriter, r *http.Request) (*model.User, bool) {
	u, ok := s.sessionUser(r)
	if !ok {
		writeError(w, http.StatusUnauthorized, "请先登录，奶蛙不认识你")
		return nil, false
	}
	return u, true
}

func writeJSON(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(value)
}

func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, ErrorResponse{Error: message})
}

func readJSON(w http.ResponseWriter, r *http.Request, target any) error {
	if r.Body == nil {
		return errors.New("请求体为空")
	}
	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(target); err != nil {
		return fmt.Errorf("请求格式不对: %w", err)
	}
	if err := decoder.Decode(&struct{}{}); err != io.EOF {
		return errors.New("请求体只能有一个 JSON 对象")
	}
	return nil
}

func securityHeaders(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("X-Frame-Options", "DENY")
		w.Header().Set("Referrer-Policy", "same-origin")
		w.Header().Set("Content-Security-Policy",
			"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; "+
				"script-src 'self'; connect-src 'self'; manifest-src 'self'; base-uri 'none'; "+
				"form-action 'self'; frame-ancestors 'none'")
		next.ServeHTTP(w, r)
	})
}

func (s *Server) sameOrigin(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet && r.Method != http.MethodHead && r.Method != http.MethodOptions {
			origin := r.Header.Get("Origin")
			if origin != "" {
				parsed, err := url.Parse(origin)
				if err != nil || parsed.Host != r.Host {
					writeError(w, http.StatusForbidden, "跨站请求被奶蛙拦下了")
					return
				}
			}
		}
		next.ServeHTTP(w, r)
	})
}

func recoverer(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		defer func() {
			if recovered := recover(); recovered != nil {
				log.Printf("panic: %v %s %s", recovered, r.Method, r.URL.Path)
				writeError(w, http.StatusInternalServerError, "奶蛙滑倒了，请稍后再试")
			}
		}()
		next.ServeHTTP(w, r)
	})
}

type statusRecorder struct {
	http.ResponseWriter
	status int
}

func (r *statusRecorder) WriteHeader(status int) {
	r.status = status
	r.ResponseWriter.WriteHeader(status)
}

func logRequests(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		rec := &statusRecorder{ResponseWriter: w, status: 200}
		next.ServeHTTP(rec, r)
		if strings.HasPrefix(r.URL.Path, "/api/") {
			log.Printf("%s %s -> %d (%s)", r.Method, r.URL.Path, rec.status, time.Since(start).Round(time.Millisecond))
		}
	})
}
