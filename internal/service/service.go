package service

import (
	"time"

	"naiwa/internal/game"
	"naiwa/internal/model"
	"naiwa/internal/store"
)

// Service owns all business rules. HTTP handlers only translate transport
// concerns (JSON, cookies, status codes) into calls on this type.
type Service struct {
	store *store.Store
}

func New(st *store.Store) *Service {
	return &Service{store: st}
}

func (s *Service) Store() *store.Store { return s.store }

func today() string {
	return time.Now().Format("2006-01-02")
}

func yesterday() string {
	return time.Now().AddDate(0, 0, -1).Format("2006-01-02")
}

func dailyTaskState(user *model.User) model.TaskState {
	if user.TaskDate != today() {
		return model.TaskState{Claimed: []string{}}
	}
	if user.Tasks.Claimed == nil {
		user.Tasks.Claimed = []string{}
	}
	return user.Tasks
}

func ensureDailyTasks(user *model.User) bool {
	if user.TaskDate == today() {
		return false
	}
	user.TaskDate = today()
	user.Tasks = model.TaskState{Claimed: []string{}}
	return true
}

// gain adds head XP (the historical field is Intimacy).
func gain(user *model.User, points int) {
	if points <= 0 {
		return
	}
	user.Intimacy += points
}

func earnPetCoins(user *model.User, coins int) {
	if coins <= 0 {
		return
	}
	if user.PetEarnDate != today() {
		user.PetEarnDate = today()
		user.PetDailyEarned = 0
	}
	user.PetPoints += coins
	user.PetDailyEarned += coins
}

func levelUpBetween(beforePoints, afterPoints int) *game.Level {
	before := game.LevelFor(beforePoints)
	after := game.LevelFor(afterPoints)
	if after.Level > before.Level {
		level := after
		return &level
	}
	return nil
}

func clampInt(value, low, high int) int {
	if value < low {
		return low
	}
	if value > high {
		return high
	}
	return value
}

func minFloat(a, b float64) float64 {
	if a < b {
		return a
	}
	return b
}

func maxFloat(a, b float64) float64 {
	if a > b {
		return a
	}
	return b
}
