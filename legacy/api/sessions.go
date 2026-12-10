//go:build legacy

package api

import (
	"net/http"
	"sync"
	"time"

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

func (s *Server) setSessionCookie(w http.ResponseWriter, token string, expires time.Time) {
	http.SetCookie(w, &http.Cookie{
		Name:     sessionCookie,
		Value:    token,
		Path:     "/",
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
		Expires:  expires,
		MaxAge:   int(time.Until(expires).Seconds()),
	})
}

func (s *Server) clearSessionCookie(w http.ResponseWriter) {
	http.SetCookie(w, &http.Cookie{
		Name:     sessionCookie,
		Value:    "",
		Path:     "/",
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
		MaxAge:   -1,
		Expires:  time.Unix(0, 0),
	})
}

func (s *Server) sessionUser(r *http.Request) (*model.User, bool) {
	cookie, err := r.Cookie(sessionCookie)
	if err != nil || cookie.Value == "" {
		return nil, false
	}
	userID, ok := s.sessions.get(cookie.Value)
	if !ok {
		return nil, false
	}
	user, err := s.store.GetUser(userID)
	if err != nil {
		return nil, false
	}
	return user, true
}
