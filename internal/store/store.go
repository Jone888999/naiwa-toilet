package store

import (
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"

	"naiwa/internal/model"
)

var ErrNotFound = errors.New("not found")
var ErrConflict = errors.New("already exists")

type Store struct {
	mu   sync.RWMutex
	path string
	db   *model.DB
}

func Open(path string) (*Store, error) {
	s := &Store{path: path}
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		return nil, err
	}
	raw, err := os.ReadFile(path)
	if errors.Is(err, os.ErrNotExist) {
		db, seedErr := Seed()
		if seedErr != nil {
			return nil, seedErr
		}
		s.db = db
		if err := s.saveLocked(); err != nil {
			return nil, err
		}
		return s, nil
	}
	if err != nil {
		return nil, err
	}
	var db model.DB
	if err := json.Unmarshal(raw, &db); err != nil {
		backup := path + ".broken-" + time.Now().Format("20060102-150405")
		_ = os.Rename(path, backup)
		seeded, seedErr := Seed()
		if seedErr != nil {
			return nil, fmt.Errorf("读取数据失败且重建失败: %w", seedErr)
		}
		s.db = seeded
		if saveErr := s.saveLocked(); saveErr != nil {
			return nil, saveErr
		}
		return s, nil
	}
	normalize(&db)
	s.db = &db
	return s, nil
}

func normalize(db *model.DB) {
	if db.Users == nil {
		db.Users = map[string]*model.User{}
	}
	if db.Accounts == nil {
		db.Accounts = map[string]string{}
	}
	for id, user := range db.Users {
		if user.ID == "" {
			user.ID = id
		}
		if user.Tasks.Claimed == nil {
			user.Tasks.Claimed = []string{}
		}
		if user.RewardsClaimed == nil {
			user.RewardsClaimed = []int{}
		}
		if user.LikedReviews == nil {
			user.LikedReviews = map[string]bool{}
		}
		if user.LikedPosts == nil {
			user.LikedPosts = map[string]bool{}
		}
		if user.Pet.Name == "" {
			user.Pet.Name = "壳壳"
		}
		if user.TaskDate == "" {
			user.TaskDate = time.Now().Format("2006-01-02")
		}
		if user.ToiletBonds == nil {
			user.ToiletBonds = map[string]*model.ToiletBond{}
		}
		if user.Favorites == nil {
			user.Favorites = []string{}
		}
		if user.PetEarnDate == "" {
			user.PetEarnDate = time.Now().Format("2006-01-02")
		}
		if user.PetPoints < 0 {
			user.PetPoints = 0
		}
		if user.Campus == "" {
			user.Campus = "前湖校区 · 北院"
		}
		if user.Account != "" {
			db.Accounts[strings.ToLower(user.Account)] = user.ID
		}
	}
	if db.Reviews == nil {
		db.Reviews = []*model.Review{}
	}
	if db.Posts == nil {
		db.Posts = []*model.Post{}
	}
}

func (s *Store) View(fn func(*model.DB) error) error {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return fn(s.db)
}

func (s *Store) Update(fn func(*model.DB) error) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	if err := fn(s.db); err != nil {
		return err
	}
	return s.saveLocked()
}

func (s *Store) saveLocked() error {
	raw, err := json.MarshalIndent(s.db, "", "  ")
	if err != nil {
		return err
	}

	// Keep the previous good file as .bak so a crash in the middle of a write,
	// or a corrupt manual edit, never loses every account at once.
	if previous, readErr := os.ReadFile(s.path); readErr == nil {
		_ = os.WriteFile(s.path+".bak", previous, 0o600)
	}

	tmp := s.path + ".tmp"
	if err := os.WriteFile(tmp, raw, 0o600); err != nil {
		return err
	}
	if err := os.Rename(tmp, s.path); err != nil {
		// Windows may keep the destination locked momentarily; retry once.
		time.Sleep(25 * time.Millisecond)
		return os.Rename(tmp, s.path)
	}
	return nil
}

func (s *Store) FindByAccount(account string) (*model.User, string, error) {
	account = strings.ToLower(strings.TrimSpace(account))
	var user *model.User
	var id string
	err := s.View(func(db *model.DB) error {
		id = db.Accounts[account]
		if id == "" {
			return ErrNotFound
		}
		user = db.Users[id]
		if user == nil {
			return ErrNotFound
		}
		return nil
	})
	return user, id, err
}

func (s *Store) GetUser(id string) (*model.User, error) {
	var user *model.User
	err := s.View(func(db *model.DB) error {
		user = db.Users[id]
		if user == nil {
			return ErrNotFound
		}
		return nil
	})
	return user, err
}

func (s *Store) CreateUser(account, nickname, password, birthDate, college string) (*model.User, error) {
	account = strings.ToLower(strings.TrimSpace(account))
	if account == "" {
		account = strings.ToLower(strings.TrimSpace(nickname))
	}
	user, err := newUser(account, nickname, password, birthDate, college)
	if err != nil {
		return nil, err
	}
	err = s.Update(func(db *model.DB) error {
		if _, exists := db.Accounts[account]; exists {
			return ErrConflict
		}
		db.Users[user.ID] = user
		db.Accounts[account] = user.ID
		return nil
	})
	if err != nil {
		return nil, err
	}
	return user, nil
}

func (s *Store) CreateGuest() (*model.User, error) {
	user, err := newGuest()
	if err != nil {
		return nil, err
	}
	err = s.Update(func(db *model.DB) error {
		db.Users[user.ID] = user
		db.Accounts[user.Account] = user.ID
		return nil
	})
	if err != nil {
		return nil, err
	}
	return user, nil
}

func (s *Store) TouchLogin(id string) {
	_ = s.Update(func(db *model.DB) error {
		if user := db.Users[id]; user != nil {
			user.LastLoginAt = time.Now().Format(time.RFC3339)
		}
		return nil
	})
}
