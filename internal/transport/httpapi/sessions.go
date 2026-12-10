package httpapi

import (
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"

	"naiwa/internal/model"
	"naiwa/internal/security"
)

const sessionCookie = "naiwa_session"

type session struct {
	UserID    string
	ExpiresAt time.Time
}

type sessionStore struct {
	mu       sync.Mutex
	sessions map[string]session
}

func newSessionStore() *sessionStore {
	return &sessionStore{sessions: map[string]session{}}
}

func (s *sessionStore) create(userID string) (string, time.Time, error) {
	token, err := security.NewToken()
	if err != nil {
		return "", time.Time{}, err
	}
	expires := time.Now().Add(7 * 24 * time.Hour)
	s.mu.Lock()
	defer s.mu.Unlock()
	s.sessions[token] = session{UserID: userID, ExpiresAt: expires}
	return token, expires, nil
}

func (s *sessionStore) get(token string) (string, bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	item, ok := s.sessions[token]
	if !ok {
		return "", false
	}
	if time.Now().After(item.ExpiresAt) {
		delete(s.sessions, token)
		return "", false
	}
	return item.UserID, true
}

func (s *sessionStore) delete(token string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	delete(s.sessions, token)
}

// requestIsHTTPS also understands a TLS-terminating reverse proxy such as
// Caddy, which forwards the original scheme in X-Forwarded-Proto.
func requestIsHTTPS(c *gin.Context) bool {
	if c.Request.TLS != nil {
		return true
	}
	return strings.EqualFold(c.Request.Header.Get("X-Forwarded-Proto"), "https")
}

func (s *Server) setSessionCookie(c *gin.Context, token string, expires time.Time) {
	http.SetCookie(c.Writer, &http.Cookie{
		Name:     sessionCookie,
		Value:    token,
		Path:     "/",
		HttpOnly: true,
		Secure:   requestIsHTTPS(c),
		SameSite: http.SameSiteLaxMode,
		Expires:  expires,
		MaxAge:   int(time.Until(expires).Seconds()),
	})
}

func (s *Server) clearSessionCookie(c *gin.Context) {
	http.SetCookie(c.Writer, &http.Cookie{
		Name:     sessionCookie,
		Value:    "",
		Path:     "/",
		HttpOnly: true,
		Secure:   requestIsHTTPS(c),
		SameSite: http.SameSiteLaxMode,
		MaxAge:   -1,
		Expires:  time.Unix(0, 0),
	})
}

func (s *Server) startSession(c *gin.Context, userID string) bool {
	token, expires, err := s.sessions.create(userID)
	if err != nil {
		fail(c, errInternal("登录状态创建失败"))
		return false
	}
	s.setSessionCookie(c, token, expires)
	return true
}

func (s *Server) sessionUser(c *gin.Context) (*model.User, bool) {
	cookie, err := c.Request.Cookie(sessionCookie)
	if err != nil || cookie.Value == "" {
		return nil, false
	}
	userID, ok := s.sessions.get(cookie.Value)
	if !ok {
		return nil, false
	}
	user, err := s.svc.User(userID)
	if err != nil {
		return nil, false
	}
	return user, true
}

const userKey = "naiwa.user"

func (s *Server) requireAuth() gin.HandlerFunc {
	return func(c *gin.Context) {
		user, ok := s.sessionUser(c)
		if !ok {
			c.AbortWithStatusJSON(http.StatusUnauthorized, errorResponse{Error: "请先登录，奶蛙不认识你"})
			return
		}
		c.Set(userKey, user)
		c.Next()
	}
}

func currentUser(c *gin.Context) *model.User {
	value, ok := c.Get(userKey)
	if !ok {
		return nil
	}
	user, _ := value.(*model.User)
	return user
}
