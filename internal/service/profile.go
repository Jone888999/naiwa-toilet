package service

import (
	"errors"
	"strconv"
	"strings"
	"unicode/utf8"

	"naiwa/internal/game"
	"naiwa/internal/model"
	"naiwa/internal/store"
)

type ProfilePatch struct {
	Nickname  *string
	Signature *string
	Birthday  *string
	College   *string
}

func (s *Service) UpdateProfile(userID string, patch ProfilePatch) (*Action, error) {
	if patch.Nickname != nil {
		name := strings.TrimSpace(*patch.Nickname)
		if n := utf8.RuneCountInString(name); n < 2 || n > 12 {
			return nil, Invalid("昵称要 2–12 个字")
		}
		patch.Nickname = &name
	}
	if patch.Signature != nil {
		sig := strings.TrimSpace(*patch.Signature)
		if utf8.RuneCountInString(sig) > 60 {
			return nil, Invalid("签名最多 60 个字，留点给别人想象")
		}
		patch.Signature = &sig
	}
	if patch.College != nil {
		college := strings.TrimSpace(*patch.College)
		if utf8.RuneCountInString(college) > 20 {
			return nil, Invalid("学院名称最多 20 个字")
		}
		patch.College = &college
	}
	if patch.Birthday != nil {
		birthday := strings.TrimSpace(*patch.Birthday)
		if birthday != "" {
			if _, err := game.ZodiacForDate(birthday); err != nil {
				return nil, Invalid(err.Error())
			}
		}
		patch.Birthday = &birthday
	}

	var profile *Profile
	err := s.store.Update(func(db *model.DB) error {
		current := db.Users[userID]
		if current == nil {
			return store.ErrNotFound
		}
		if patch.Nickname != nil {
			current.Nickname = *patch.Nickname
		}
		if patch.Signature != nil {
			current.Signature = *patch.Signature
		}
		if patch.Birthday != nil {
			current.BirthDate = *patch.Birthday
		}
		if patch.College != nil {
			current.College = *patch.College
		}
		profile = buildProfile(db, current)
		return nil
	})
	if err != nil {
		return nil, Internal("资料保存失败，请稍后再试")
	}
	return &Action{Profile: profile, Message: "资料已更新"}, nil
}

func (s *Service) SetAvatar(userID, avatarID string) (*Action, error) {
	current, err := s.User(userID)
	if err != nil {
		return nil, err
	}
	level := game.LevelFor(current.Intimacy)
	if !game.AvatarUnlocked(avatarID, level) {
		return nil, Forbidden("这个形象还没有解锁，先攒攒头衔分")
	}
	var profile *Profile
	err = s.store.Update(func(db *model.DB) error {
		user := db.Users[userID]
		if user == nil {
			return store.ErrNotFound
		}
		user.AvatarID = avatarID
		profile = buildProfile(db, user)
		return nil
	})
	if err != nil {
		return nil, Internal("头像切换失败")
	}
	return &Action{Profile: profile, Message: "头像已切换"}, nil
}

func (s *Service) ToggleFavorite(userID, toiletID string) (*Action, error) {
	if _, found := toiletByID(toiletID); !found {
		return nil, Invalid("这个坑位不存在")
	}
	var profile *Profile
	added := false
	err := s.store.Update(func(db *model.DB) error {
		current := db.Users[userID]
		if current == nil {
			return store.ErrNotFound
		}
		for i, id := range current.Favorites {
			if id == toiletID {
				current.Favorites = append(current.Favorites[:i], current.Favorites[i+1:]...)
				profile = buildProfile(db, current)
				return nil
			}
		}
		current.Favorites = append(current.Favorites, toiletID)
		added = true
		profile = buildProfile(db, current)
		return nil
	})
	if err != nil {
		return nil, Internal("收藏操作失败")
	}
	message := "已取消收藏"
	if added {
		message = "已加入我的收藏"
	}
	return &Action{Profile: profile, Message: message}, nil
}

func (s *Service) LikeReview(userID, reviewID string) (*Action, error) {
	var profile *Profile
	err := s.store.Update(func(db *model.DB) error {
		current := db.Users[userID]
		if current == nil {
			return store.ErrNotFound
		}
		var review *model.Review
		for _, item := range db.Reviews {
			if item.ID == reviewID {
				review = item
				break
			}
		}
		if review == nil {
			return store.ErrNotFound
		}
		if current.LikedReviews[reviewID] {
			delete(current.LikedReviews, reviewID)
			if review.Likes > 0 {
				review.Likes--
			}
		} else {
			current.LikedReviews[reviewID] = true
			review.Likes++
		}
		profile = buildProfile(db, current)
		return nil
	})
	if errors.Is(err, store.ErrNotFound) {
		return nil, NotFound("这条评价不存在")
	}
	if err != nil {
		return nil, Internal("点赞失败")
	}
	return &Action{Profile: profile, Message: "点赞已记录"}, nil
}

func (s *Service) ClaimTask(userID, taskID string) (*Action, error) {
	var def *game.TaskDef
	for i := range game.TaskDefs {
		if game.TaskDefs[i].ID == taskID {
			def = &game.TaskDefs[i]
			break
		}
	}
	if def == nil {
		return nil, NotFound("没有这个任务")
	}
	var profile *Profile
	var after *game.Level
	err := s.store.Update(func(db *model.DB) error {
		current := db.Users[userID]
		if current == nil {
			return store.ErrNotFound
		}
		ensureDailyTasks(current)
		if hasString(current.Tasks.Claimed, taskID) {
			return errClaimed
		}
		if taskProgress(current, taskID) < def.Target {
			return errIncomplete
		}
		before := current.Intimacy
		current.Tasks.Claimed = append(current.Tasks.Claimed, taskID)
		gain(current, def.Reward)
		after = levelUpBetween(before, current.Intimacy)
		profile = buildProfile(db, current)
		return nil
	})
	if errors.Is(err, errClaimed) {
		return nil, Conflict("这个任务已经领过了")
	}
	if errors.Is(err, errIncomplete) {
		return nil, Invalid("任务还没完成，先去拉一趟")
	}
	if err != nil {
		return nil, Internal("领取失败")
	}
	return &Action{Profile: profile, LevelUp: after, Gained: def.Reward, Message: "任务奖励已到账"}, nil
}

func (s *Service) RecordNavigation(userID, toiletID string) (*Action, error) {
	if _, found := toiletByID(toiletID); !found {
		return nil, Invalid("这个坑位不存在")
	}
	var profile *Profile
	var after *game.Level
	gained := 0
	err := s.store.Update(func(db *model.DB) error {
		current := db.Users[userID]
		if current == nil {
			return store.ErrNotFound
		}
		ensureDailyTasks(current)
		if current.Tasks.Navigate < 1 {
			before := current.Intimacy
			current.Tasks.Navigate = 1
			gain(current, 10)
			gained = 10
			after = levelUpBetween(before, current.Intimacy)
		}
		profile = buildProfile(db, current)
		return nil
	})
	if err != nil {
		return nil, Internal("导航任务记录失败")
	}
	message := "路线已规划"
	if gained > 0 {
		message = "首次导航 +10 头衔分，已规划最短路线"
	}
	return &Action{Profile: profile, LevelUp: after, Gained: gained, Message: message}, nil
}

func (s *Service) RecordShare(userID string) (*Action, error) {
	var profile *Profile
	err := s.store.Update(func(db *model.DB) error {
		current := db.Users[userID]
		if current == nil {
			return store.ErrNotFound
		}
		ensureDailyTasks(current)
		current.Tasks.Share = 1
		profile = buildProfile(db, current)
		return nil
	})
	if err != nil {
		return nil, Internal("分享任务记录失败")
	}
	return &Action{Profile: profile, Message: "分享任务已完成"}, nil
}

func (s *Service) ClaimReward(userID string, rewardID int) (*Action, error) {
	user, err := s.User(userID)
	if err != nil {
		return nil, err
	}
	level := game.LevelFor(user.Intimacy)
	required := 0
	for _, reward := range game.RewardsFor(level, user.RewardsClaimed) {
		if reward.ID != rewardID {
			continue
		}
		required = reward.RequiredLevel
		if reward.Claimed {
			return nil, Conflict("这件补给已经领过了")
		}
		if !reward.Ready {
			return nil, Forbidden("头衔还不够，先攒头衔分")
		}
	}
	if required == 0 {
		return nil, NotFound("没有这个奖励")
	}
	var profile *Profile
	if err := s.store.Update(func(db *model.DB) error {
		current := db.Users[userID]
		if current == nil {
			return store.ErrNotFound
		}
		current.RewardsClaimed = append(current.RewardsClaimed, rewardID)
		profile = buildProfile(db, current)
		return nil
	}); err != nil {
		return nil, Internal("奖励领取失败")
	}
	return &Action{Profile: profile, Message: "补给领取成功"}, nil
}

// ParseRewardID is a small helper used by the transport layer.
func ParseRewardID(raw string) (int, error) {
	id, err := strconv.Atoi(raw)
	if err != nil {
		return 0, Invalid("奖励编号不对")
	}
	return id, nil
}

var (
	errClaimed    = errors.New("task already claimed")
	errIncomplete = errors.New("task incomplete")
)
