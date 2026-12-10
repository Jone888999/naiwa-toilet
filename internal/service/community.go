package service

import (
	"strings"
	"time"
	"unicode/utf8"

	"naiwa/internal/game"
	"naiwa/internal/model"
	"naiwa/internal/security"
	"naiwa/internal/store"
)

func (s *Service) CreatePost(userID, text string) (*Action, error) {
	text = strings.TrimSpace(text)
	if n := utf8.RuneCountInString(text); n < 2 || n > 220 {
		return nil, Invalid("动态要 2–220 个字")
	}
	id, err := security.RandomID("p_")
	if err != nil {
		return nil, Internal("动态 ID 生成失败")
	}
	var profile *Profile
	err = s.store.Update(func(db *model.DB) error {
		current := db.Users[userID]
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
		return nil, Internal("发布失败，奶蛙正在通厕所")
	}
	return &Action{Profile: profile, Message: "动态已发布"}, nil
}

func (s *Service) LikePost(userID, postID string) (*Action, error) {
	var profile *Profile
	err := s.store.Update(func(db *model.DB) error {
		current := db.Users[userID]
		if current == nil {
			return store.ErrNotFound
		}
		var post *model.Post
		for _, item := range db.Posts {
			if item.ID == postID {
				post = item
				break
			}
		}
		if post == nil {
			return store.ErrNotFound
		}
		if current.LikedPosts[postID] {
			delete(current.LikedPosts, postID)
			if post.Likes > 0 {
				post.Likes--
			}
		} else {
			current.LikedPosts[postID] = true
			post.Likes++
		}
		profile = buildProfile(db, current)
		return nil
	})
	if err == store.ErrNotFound {
		return nil, NotFound("这条动态不存在")
	}
	if err != nil {
		return nil, Internal("点赞失败")
	}
	return &Action{Profile: profile, Message: "点赞已记录"}, nil
}
