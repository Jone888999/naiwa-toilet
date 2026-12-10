//go:build legacy

package api

import (
	"errors"
	"net/http"
	"strings"
	"time"
	"unicode/utf8"

	"naiwa/internal/game"
	"naiwa/internal/model"
	"naiwa/internal/security"
	"naiwa/internal/store"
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

func (s *Server) handleSession(w http.ResponseWriter, r *http.Request) {
	user, ok := s.sessionUser(r)
	if !ok {
		writeJSON(w, http.StatusOK, map[string]any{"authenticated": false})
		return
	}
	profile := s.profileFor(user.ID)
	writeJSON(w, http.StatusOK, map[string]any{"authenticated": true, "profile": profile})
}

func (s *Server) handleRegister(w http.ResponseWriter, r *http.Request) {
	var req registerRequest
	if err := readJSON(w, r, &req); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	req.Nickname = strings.TrimSpace(req.Nickname)
	req.Account = strings.TrimSpace(req.Account)
	req.Birthday = strings.TrimSpace(req.Birthday)
	req.College = strings.TrimSpace(req.College)
	if count := utf8.RuneCountInString(req.Nickname); count < 2 || count > 12 {
		writeError(w, http.StatusBadRequest, "昵称要 2–12 个字，太长奶蛙记不住")
		return
	}
	if len(req.Password) < 6 || len(req.Password) > 72 {
		writeError(w, http.StatusBadRequest, "暗号要 6–72 位，别用 123456")
		return
	}
	if req.Account == "" {
		req.Account = req.Nickname
	}
	if len(req.Account) < 2 || len(req.Account) > 24 || strings.ContainsAny(req.Account, " \t\r\n/\\") {
		writeError(w, http.StatusBadRequest, "登录 ID 要 2–24 个字符，不能包含空格或斜杠")
		return
	}
	if req.Birthday != "" {
		if _, err := game.ZodiacForDate(req.Birthday); err != nil {
			writeError(w, http.StatusBadRequest, err.Error())
			return
		}
	}
	if utf8.RuneCountInString(req.College) > 20 {
		writeError(w, http.StatusBadRequest, "学院名称不能超过 20 个字")
		return
	}

	user, err := s.store.CreateUser(req.Account, req.Nickname, req.Password, req.Birthday, req.College)
	if errors.Is(err, store.ErrConflict) {
		writeError(w, http.StatusConflict, "这个登录 ID 已经被占用了，换一个吧")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "注册失败，奶蛙正在通厕所")
		return
	}
	profile := s.profileFor(user.ID)
	if profile == nil {
		writeError(w, http.StatusInternalServerError, "注册成功但资料读取失败")
		return
	}
	if !s.startSession(w, user.ID) {
		return
	}
	writeJSON(w, http.StatusCreated, ActionResponse{Profile: profile, Message: "注册成功，新人礼包 +100 头衔分已到账"})
}

func (s *Server) handleLogin(w http.ResponseWriter, r *http.Request) {
	var req loginRequest
	if err := readJSON(w, r, &req); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	req.Account = strings.TrimSpace(req.Account)
	user, _, err := s.store.FindByAccount(req.Account)
	if err != nil || user == nil || user.IsGuest ||
		!security.VerifyPassword(req.Password, user.PasswordSalt, user.PasswordHash) {
		writeError(w, http.StatusUnauthorized, "账号或暗号不对，再想想")
		return
	}
	if !s.startSession(w, user.ID) {
		return
	}
	s.store.TouchLogin(user.ID)
	profile := s.profileFor(user.ID)
	writeJSON(w, http.StatusOK, ActionResponse{Profile: profile, Message: "欢迎回来，今天也要拉得漂亮"})
}

func (s *Server) handleGuest(w http.ResponseWriter, r *http.Request) {
	user, err := s.store.CreateGuest()
	if err != nil {
		writeError(w, http.StatusInternalServerError, "游客通道暂时堵塞")
		return
	}
	profile := s.profileFor(user.ID)
	if !s.startSession(w, user.ID) {
		return
	}
	writeJSON(w, http.StatusCreated, ActionResponse{Profile: profile, Message: "游客通道已开启，今天也要拉得漂亮"})
}

func (s *Server) handleLogout(w http.ResponseWriter, r *http.Request) {
	if cookie, err := r.Cookie(sessionCookie); err == nil {
		s.sessions.delete(cookie.Value)
	}
	s.clearSessionCookie(w)
	writeJSON(w, http.StatusOK, map[string]any{"ok": true})
}

func (s *Server) startSession(w http.ResponseWriter, userID string) bool {
	token, expires, err := s.sessions.create(userID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "登录状态创建失败")
		return false
	}
	s.setSessionCookie(w, token, expires)
	return true
}

func (s *Server) profileFor(userID string) *ProfileResponse {
	var profile *ProfileResponse
	_ = s.store.View(func(db *model.DB) error {
		user := db.Users[userID]
		if user == nil {
			return store.ErrNotFound
		}
		profile = buildProfile(db, user)
		return nil
	})
	return profile
}

func (s *Server) handleMe(w http.ResponseWriter, r *http.Request) {
	user, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	profile := s.profileFor(user.ID)
	writeJSON(w, http.StatusOK, map[string]any{"profile": profile, "serverTime": time.Now().Format(time.RFC3339)})
}
