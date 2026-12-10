package service

import (
	"errors"
	"strings"
	"unicode/utf8"

	"naiwa/internal/game"
	"naiwa/internal/model"
	"naiwa/internal/security"
	"naiwa/internal/store"
)

type RegisterInput struct {
	Account  string
	Nickname string
	Password string
	Birthday string
	College  string
}

// Register validates the signup form, creates the account and returns the
// freshly built profile so the transport can start a session for it.
func (s *Service) Register(in RegisterInput) (*model.User, *Action, error) {
	in.Nickname = strings.TrimSpace(in.Nickname)
	in.Account = strings.TrimSpace(in.Account)
	in.Birthday = strings.TrimSpace(in.Birthday)
	in.College = strings.TrimSpace(in.College)

	if n := utf8.RuneCountInString(in.Nickname); n < 2 || n > 12 {
		return nil, nil, Invalid("昵称要 2–12 个字，太长奶蛙记不住")
	}
	if len(in.Password) < 6 || len(in.Password) > 72 {
		return nil, nil, Invalid("暗号要 6–72 位，别用 123456")
	}
	if in.Account == "" {
		in.Account = in.Nickname
	}
	if len(in.Account) < 2 || len(in.Account) > 24 || strings.ContainsAny(in.Account, " \t\r\n/\\") {
		return nil, nil, Invalid("登录 ID 要 2–24 个字符，不能包含空格或斜杠")
	}
	if in.Birthday != "" {
		if _, err := game.ZodiacForDate(in.Birthday); err != nil {
			return nil, nil, Invalid(err.Error())
		}
	}
	if utf8.RuneCountInString(in.College) > 20 {
		return nil, nil, Invalid("学院名称不能超过 20 个字")
	}

	user, err := s.store.CreateUser(in.Account, in.Nickname, in.Password, in.Birthday, in.College)
	if errors.Is(err, store.ErrConflict) {
		return nil, nil, Conflict("这个登录 ID 已经被占用了，换一个吧")
	}
	if err != nil {
		return nil, nil, Internal("注册失败，奶蛙正在通厕所")
	}
	profile, err := s.Profile(user.ID)
	if err != nil {
		return nil, nil, Internal("注册成功但资料读取失败")
	}
	return user, &Action{Profile: profile, Message: "注册成功，新人礼包 +100 头衔分已到账"}, nil
}

func (s *Service) Login(account, password string) (*model.User, *Action, error) {
	account = strings.TrimSpace(account)
	user, _, err := s.store.FindByAccount(account)
	if err != nil || user == nil || user.IsGuest ||
		!security.VerifyPassword(password, user.PasswordSalt, user.PasswordHash) {
		return nil, nil, Unauthorized("账号或暗号不对，再想想")
	}
	s.store.TouchLogin(user.ID)
	profile, err := s.Profile(user.ID)
	if err != nil {
		return nil, nil, Internal("登录成功但资料读取失败")
	}
	return user, &Action{Profile: profile, Message: "欢迎回来，今天也要拉得漂亮"}, nil
}

func (s *Service) Guest() (*model.User, *Action, error) {
	user, err := s.store.CreateGuest()
	if err != nil {
		return nil, nil, Internal("游客通道暂时堵塞")
	}
	profile, err := s.Profile(user.ID)
	if err != nil {
		return nil, nil, Internal("游客资料读取失败")
	}
	return user, &Action{Profile: profile, Message: "游客通道已开启，今天也要拉得漂亮"}, nil
}

func (s *Service) User(id string) (*model.User, error) {
	user, err := s.store.GetUser(id)
	if err != nil || user == nil {
		return nil, NotFound("奶蛙不认识这个账号")
	}
	return user, nil
}

// Profile builds the whole client-facing aggregate for one user.
func (s *Service) Profile(userID string) (*Profile, error) {
	var profile *Profile
	err := s.store.View(func(db *model.DB) error {
		user := db.Users[userID]
		if user == nil {
			return store.ErrNotFound
		}
		profile = buildProfile(db, user)
		return nil
	})
	if errors.Is(err, store.ErrNotFound) {
		return nil, NotFound("奶蛙不认识这个账号")
	}
	if err != nil {
		return nil, Internal("资料读取失败")
	}
	return profile, nil
}

// ProfileAt is used inside a store transaction, where the DB is already locked
// and the caller holds the freshest user pointer.
func ProfileAt(db *model.DB, user *model.User) *Profile {
	return buildProfile(db, user)
}
