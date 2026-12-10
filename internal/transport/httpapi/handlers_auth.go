package httpapi

import (
	"net/http"
	"time"

	"github.com/gin-gonic/gin"

	"naiwa/internal/service"
)

type loginRequest struct {
	Account  string `json:"account"`
	Password string `json:"password"`
}

type registerRequest struct {
	Account  string `json:"account"`
	Nickname string `json:"nickname"`
	Password string `json:"password"`
	Birthday string `json:"birthday"`
	College  string `json:"college"`
}

type updateMeRequest struct {
	Nickname  *string `json:"nickname"`
	Signature *string `json:"signature"`
	Birthday  *string `json:"birthday"`
	College   *string `json:"college"`
}

type avatarRequest struct {
	AvatarID string `json:"avatarId"`
}

func (s *Server) handleHealth(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"ok":      true,
		"version": service.Version,
		"uptime":  time.Since(s.started).Round(time.Second).String(),
	})
}

func (s *Server) handleSession(c *gin.Context) {
	user, ok := s.sessionUser(c)
	if !ok {
		c.JSON(http.StatusOK, gin.H{"authenticated": false})
		return
	}
	profile, err := s.svc.Profile(user.ID)
	if err != nil {
		fail(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{"authenticated": true, "profile": profile})
}

func (s *Server) handleRegister(c *gin.Context) {
	var req registerRequest
	if err := bindJSON(c, &req); err != nil {
		fail(c, service.Invalid(err.Error()))
		return
	}
	user, action, err := s.svc.Register(service.RegisterInput{
		Account: req.Account, Nickname: req.Nickname, Password: req.Password,
		Birthday: req.Birthday, College: req.College,
	})
	if err != nil {
		fail(c, err)
		return
	}
	if !s.startSession(c, user.ID) {
		return
	}
	c.JSON(http.StatusCreated, action)
}

func (s *Server) handleLogin(c *gin.Context) {
	var req loginRequest
	if err := bindJSON(c, &req); err != nil {
		fail(c, service.Invalid(err.Error()))
		return
	}
	user, action, err := s.svc.Login(req.Account, req.Password)
	if err != nil {
		fail(c, err)
		return
	}
	if !s.startSession(c, user.ID) {
		return
	}
	c.JSON(http.StatusOK, action)
}

func (s *Server) handleGuest(c *gin.Context) {
	user, action, err := s.svc.Guest()
	if err != nil {
		fail(c, err)
		return
	}
	if !s.startSession(c, user.ID) {
		return
	}
	c.JSON(http.StatusCreated, action)
}

func (s *Server) handleLogout(c *gin.Context) {
	if cookie, err := c.Request.Cookie(sessionCookie); err == nil {
		s.sessions.delete(cookie.Value)
	}
	s.clearSessionCookie(c)
	c.JSON(http.StatusOK, gin.H{"ok": true})
}

func (s *Server) handleMe(c *gin.Context) {
	user := currentUser(c)
	profile, err := s.svc.Profile(user.ID)
	if err != nil {
		fail(c, err)
		return
	}
	c.JSON(http.StatusOK, gin.H{
		"profile":    profile,
		"serverTime": time.Now().Format(time.RFC3339),
	})
}

func (s *Server) handleUpdateMe(c *gin.Context) {
	user := currentUser(c)
	var req updateMeRequest
	if err := bindJSON(c, &req); err != nil {
		fail(c, service.Invalid(err.Error()))
		return
	}
	action, err := s.svc.UpdateProfile(user.ID, service.ProfilePatch{
		Nickname: req.Nickname, Signature: req.Signature,
		Birthday: req.Birthday, College: req.College,
	})
	if err != nil {
		fail(c, err)
		return
	}
	c.JSON(http.StatusOK, action)
}

func (s *Server) handleAvatar(c *gin.Context) {
	user := currentUser(c)
	var req avatarRequest
	if err := bindJSON(c, &req); err != nil {
		fail(c, service.Invalid(err.Error()))
		return
	}
	action, err := s.svc.SetAvatar(user.ID, req.AvatarID)
	if err != nil {
		fail(c, err)
		return
	}
	c.JSON(http.StatusOK, action)
}
