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

func (s *Server) handlePostCreate(w http.ResponseWriter, r *http.Request) {
	user, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	var req postCreateRequest
	if err := readJSON(w, r, &req); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	text := strings.TrimSpace(req.Text)
	if n := utf8.RuneCountInString(text); n < 2 || n > 220 {
		writeError(w, http.StatusBadRequest, "动态要 2–220 个字")
		return
	}
	id, err := security.RandomID("p_")
	if err != nil {
		writeError(w, http.StatusInternalServerError, "动态 ID 生成失败")
		return
	}
	var profile *ProfileResponse
	err = s.store.Update(func(db *model.DB) error {
		current := db.Users[user.ID]
		if current == nil {
			return store.ErrNotFound
		}
		level := game.LevelFor(current.Intimacy)
		db.Posts = append([]*model.Post{{
			ID: id, UserID: current.ID, UserName: current.Nickname, UserBadge: level.Title,
			AvatarEmoji: "🐸", AvatarBg: "#ffe08c", Text: text,
			Comments: 0, CreatedAt: time.Now().Format(time.RFC3339),
		}}, db.Posts...)
		profile = buildProfile(db, current)
		return nil
	})
	if err != nil {
		writeError(w, http.StatusInternalServerError, "发布失败，奶蛙正在通厕所")
		return
	}
	writeJSON(w, http.StatusCreated, ActionResponse{Profile: profile, Message: "动态已发布"})
}

func (s *Server) handlePostLike(w http.ResponseWriter, r *http.Request) {
	user, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	id := r.PathValue("id")
	var profile *ProfileResponse
	err := s.store.Update(func(db *model.DB) error {
		current := db.Users[user.ID]
		if current == nil {
			return store.ErrNotFound
		}
		var post *model.Post
		for _, item := range db.Posts {
			if item.ID == id {
				post = item
				break
			}
		}
		if post == nil {
			return errors.New("not found")
		}
		if current.LikedPosts[id] {
			delete(current.LikedPosts, id)
			if post.Likes > 0 {
				post.Likes--
			}
		} else {
			current.LikedPosts[id] = true
			post.Likes++
		}
		profile = buildProfile(db, current)
		return nil
	})
	if err != nil {
		if err.Error() == "not found" {
			writeError(w, http.StatusNotFound, "这条动态不存在")
		} else {
			writeError(w, http.StatusInternalServerError, "点赞失败")
		}
		return
	}
	writeJSON(w, http.StatusOK, ActionResponse{Profile: profile, Message: "点赞已记录"})
}
