package service

import (
	"fmt"
	"strings"
	"time"
	"unicode/utf8"

	"naiwa/internal/game"
	"naiwa/internal/model"
	"naiwa/internal/security"
	"naiwa/internal/store"
)

type CheckinInput struct {
	ToiletID string
	Rating   int
	Tags     []string
	Text     string
}

// Checkin is the single write path for rating a toilet. It combines the
// review, head XP, the per-toilet bond, pet coins and task progress so the
// client can never earn those separately.
func (s *Service) Checkin(userID string, in CheckinInput) (*Action, error) {
	toilet, found := toiletByID(in.ToiletID)
	if !found {
		return nil, Invalid("这个坑位不存在")
	}
	if in.Rating < 1 || in.Rating > 5 {
		return nil, Invalid("评分要在 1–5 坨之间")
	}
	text := strings.TrimSpace(in.Text)
	if utf8.RuneCountInString(text) > 300 {
		return nil, Invalid("评价最多 300 个字，坑位门板写不下")
	}
	tags := cleanTags(in.Tags)
	if len(tags) == 0 {
		tags = []string{"刚打卡"}
	}
	reviewID, err := security.RandomID("r_")
	if err != nil {
		return nil, Internal("生成评价 ID 失败")
	}

	points := 30
	if utf8.RuneCountInString(text) >= 10 {
		points = 50
	}

	now := time.Now()
	date := today()
	yday := yesterday()
	bondGain := 0
	coinsGain := 0
	bondLevelUpTitle := ""
	var profile *Profile
	var after *game.Level

	err = s.store.Update(func(db *model.DB) error {
		current := db.Users[userID]
		if current == nil {
			return store.ErrNotFound
		}
		beforePoints := current.Intimacy
		ensureDailyTasks(current)
		current.Checkins++
		if current.LastCheckinDate == date {
			// Same day again: keep the global streak as-is.
		} else if current.LastCheckinDate == yday {
			current.Streak++
		} else {
			current.Streak = 1
		}
		current.LastCheckinDate = date
		current.Tasks.Checkin = 1

		if current.ToiletBonds == nil {
			current.ToiletBonds = map[string]*model.ToiletBond{}
		}
		bond := current.ToiletBonds[toilet.ID]
		if bond == nil {
			bond = &model.ToiletBond{}
			current.ToiletBonds[toilet.ID] = bond
		}
		if bond.LastCheckin != date {
			beforeBondLevel := game.BondLevelFor(bond.Intimacy)
			if bond.LastCheckin == yday {
				bond.Streak++
			} else {
				bond.Streak = 1
			}
			bond.Checkins++
			bondGain = game.BondGain(bond.Streak)
			bond.Intimacy += bondGain
			bond.LastCheckin = date
			coinsGain = game.CoinsForBond(bond.Streak, bond.Intimacy)
			earnPetCoins(current, coinsGain)
			afterBondLevel := game.BondLevelFor(bond.Intimacy)
			if afterBondLevel.Level > beforeBondLevel.Level {
				bondLevelUpTitle = afterBondLevel.Title
			}
		} else {
			// Same toilet, same day: keep the review but do not farm XP.
			points = 10
		}

		reviewText := text
		if reviewText == "" {
			reviewText = "打卡成功，坑位状态良好。"
		}
		db.Reviews = append([]*model.Review{{
			ID: reviewID, UserID: current.ID, UserName: current.Nickname, UserAvatar: current.AvatarID,
			ToiletID: toilet.ID, ToiletName: toilet.Name, Area: toilet.Area, Distance: toilet.Distance,
			Rating: in.Rating, Tags: tags, Text: reviewText, CreatedAt: now.Format(time.RFC3339),
		}}, db.Reviews...)
		if utf8.RuneCountInString(text) >= 10 {
			current.Tasks.Review = 1
		}
		gain(current, points)
		after = levelUpBetween(beforePoints, current.Intimacy)
		profile = buildProfile(db, current)
		return nil
	})
	if err != nil {
		return nil, Internal("打卡失败，请稍后再试")
	}

	base := fmt.Sprintf("打卡成功，头衔分 +%d", points)
	if points == 50 {
		base = "高质量打卡成功，头衔分 +50"
	} else if points == 10 {
		base = "今日重复打卡，头衔分 +10"
	}
	message := base
	if bondGain > 0 {
		message = fmt.Sprintf("%s · 与「%s」亲密度 +%d · 便便币 +%d", base, toilet.Landmark, bondGain, coinsGain)
		if bondLevelUpTitle != "" {
			message += " · 关系升级为「" + bondLevelUpTitle + "」"
		}
	} else {
		message = base + " · 今日该坑位亲密度已记录"
	}
	return &Action{Profile: profile, LevelUp: after, Gained: points, Message: message}, nil
}
