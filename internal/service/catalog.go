package service

import (
	"strings"
	"unicode/utf8"

	"naiwa/internal/campus"
	"naiwa/internal/game"
	"naiwa/internal/model"
)

func toiletByID(id string) (model.Toilet, bool) {
	for _, toilet := range campus.Toilets {
		if toilet.ID == id {
			return toilet, true
		}
	}
	return model.Toilet{}, false
}

func cleanTags(tags []string) []string {
	out := make([]string, 0, len(tags))
	for _, tag := range tags {
		tag = strings.TrimSpace(tag)
		if tag == "" || utf8.RuneCountInString(tag) > 12 || len(out) >= 4 {
			continue
		}
		out = append(out, tag)
	}
	return out
}

func taskProgress(user *model.User, id string) int {
	switch id {
	case "checkin":
		return user.Tasks.Checkin
	case "review":
		return user.Tasks.Review
	case "navigate":
		return user.Tasks.Navigate
	case "share":
		return user.Tasks.Share
	default:
		return 0
	}
}

func hasString(items []string, target string) bool {
	for _, item := range items {
		if item == target {
			return true
		}
	}
	return false
}

// Catalog data is intentionally read-only here. The facilities module can swap
// the campus source without touching auth, check-in or pet rules.
func (s *Service) Toilets() []model.Toilet { return campus.Toilets }
func (s *Service) Zodiacs() []game.Zodiac  { return game.AllZodiacs() }
func (s *Service) Disclaimer() string      { return campus.Note }
