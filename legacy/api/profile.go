//go:build legacy

package api

import (
	"errors"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"naiwa/internal/campus"
	"naiwa/internal/game"
	"naiwa/internal/model"
	"naiwa/internal/security"
	"naiwa/internal/store"
)

type updateMeRequest struct {
	Nickname  *string `json:"nickname"`
	Signature *string `json:"signature"`
	Birthday  *string `json:"birthday"`
	College   *string `json:"college"`
}

type avatarRequest struct {
	AvatarID string `json:"avatarId"`
}

type checkinRequest struct {
	ToiletID string   `json:"toiletId"`
	Rating   int      `json:"rating"`
	Tags     []string `json:"tags"`
	Text     string   `json:"text"`
}

type navigationRequest struct {
	ToiletID string `json:"toiletId"`
}

type petCareRequest struct {
	Action string `json:"action"`
}

type petShopRequest struct {
	Item string `json:"item"`
}

type favoriteRequest struct {
	ToiletID string `json:"toiletId"`
}

type petRenameRequest struct {
	Name string `json:"name"`
}

type postCreateRequest struct {
	Text string `json:"text"`
}

func (s *Server) handleUpdateMe(w http.ResponseWriter, r *http.Request) {
	user, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	var req updateMeRequest
	if err := readJSON(w, r, &req); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	if req.Nickname != nil {
		name := strings.TrimSpace(*req.Nickname)
		if n := utf8.RuneCountInString(name); n < 2 || n > 12 {
			writeError(w, http.StatusBadRequest, "昵称要 2–12 个字")
			return
		}
		req.Nickname = &name
	}
	if req.Signature != nil {
		sig := strings.TrimSpace(*req.Signature)
		if utf8.RuneCountInString(sig) > 60 {
			writeError(w, http.StatusBadRequest, "签名最多 60 个字，留点给别人想象")
			return
		}
		req.Signature = &sig
	}
	if req.College != nil {
		college := strings.TrimSpace(*req.College)
		if utf8.RuneCountInString(college) > 20 {
			writeError(w, http.StatusBadRequest, "学院名称最多 20 个字")
			return
		}
		req.College = &college
	}
	if req.Birthday != nil {
		birthday := strings.TrimSpace(*req.Birthday)
		if birthday != "" {
			if _, err := game.ZodiacForDate(birthday); err != nil {
				writeError(w, http.StatusBadRequest, err.Error())
				return
			}
		}
		req.Birthday = &birthday
	}

	err := s.store.Update(func(db *model.DB) error {
		current := db.Users[user.ID]
		if current == nil {
			return store.ErrNotFound
		}
		if req.Nickname != nil {
			current.Nickname = *req.Nickname
		}
		if req.Signature != nil {
			current.Signature = *req.Signature
		}
		if req.Birthday != nil {
			current.BirthDate = *req.Birthday
		}
		if req.College != nil {
			current.College = *req.College
		}
		return nil
	})
	if err != nil {
		writeError(w, http.StatusInternalServerError, "资料保存失败，请稍后再试")
		return
	}
	writeJSON(w, http.StatusOK, ActionResponse{Profile: s.profileFor(user.ID), Message: "资料已更新"})
}

func (s *Server) handleAvatar(w http.ResponseWriter, r *http.Request) {
	user, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	var req avatarRequest
	if err := readJSON(w, r, &req); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	level := game.LevelFor(user.Intimacy)
	if !game.AvatarUnlocked(req.AvatarID, level) {
		writeError(w, http.StatusForbidden, "这个形象还没有解锁，先攒攒头衔分")
		return
	}
	err := s.store.Update(func(db *model.DB) error {
		current := db.Users[user.ID]
		if current == nil {
			return store.ErrNotFound
		}
		current.AvatarID = req.AvatarID
		return nil
	})
	if err != nil {
		writeError(w, http.StatusInternalServerError, "头像切换失败")
		return
	}
	writeJSON(w, http.StatusOK, ActionResponse{Profile: s.profileFor(user.ID), Message: "头像已切换"})
}

func (s *Server) handleCheckin(w http.ResponseWriter, r *http.Request) {
	user, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	var req checkinRequest
	if err := readJSON(w, r, &req); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	toilet, found := toiletByID(req.ToiletID)
	if !found {
		writeError(w, http.StatusBadRequest, "这个坑位不存在")
		return
	}
	if req.Rating < 1 || req.Rating > 5 {
		writeError(w, http.StatusBadRequest, "评分要在 1–5 坨之间")
		return
	}
	text := strings.TrimSpace(req.Text)
	if utf8.RuneCountInString(text) > 300 {
		writeError(w, http.StatusBadRequest, "评价最多 300 个字，坑位门板写不下")
		return
	}
	tags := cleanTags(req.Tags)
	beforePoints := user.Intimacy
	id, err := security.RandomID("r_")
	if err != nil {
		writeError(w, http.StatusInternalServerError, "生成评价 ID 失败")
		return
	}
	points := 30
	if utf8.RuneCountInString(text) >= 10 {
		points = 50
	}
	var after *game.Level
	var profile *ProfileResponse
	now := time.Now()
	date := now.Format("2006-01-02")
	yesterday := now.AddDate(0, 0, -1).Format("2006-01-02")
	bondGain := 0
	coinsGain := 0
	bondLevelUpTitle := ""

	err = s.store.Update(func(db *model.DB) error {
		current := db.Users[user.ID]
		if current == nil {
			return store.ErrNotFound
		}
		ensureDailyTasks(current)
		current.Checkins++
		if current.LastCheckinDate == date {
			// Keep the streak.
		} else if current.LastCheckinDate == yesterday {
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
			if bond.LastCheckin == yesterday {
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
			// Same toilet, same day: keep the review, but don't farm head XP.
			points = 10
		}

		reviewText := text
		if reviewText == "" {
			reviewText = "打卡成功，坑位状态良好。"
		}
		if len(tags) == 0 {
			tags = []string{"刚打卡"}
		}
		userAvatar := current.AvatarID
		db.Reviews = append([]*model.Review{{
			ID: id, UserID: current.ID, UserName: current.Nickname, UserAvatar: userAvatar,
			ToiletID: toilet.ID, ToiletName: toilet.Name, Area: toilet.Area, Distance: toilet.Distance,
			Rating: req.Rating, Tags: tags, Text: reviewText, CreatedAt: now.Format(time.RFC3339),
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
		writeError(w, http.StatusInternalServerError, "打卡失败，请稍后再试")
		return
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
	writeJSON(w, http.StatusCreated, ActionResponse{Profile: profile, LevelUp: after, Gained: points, Message: message})
}

func (s *Server) handleFavoriteToggle(w http.ResponseWriter, r *http.Request) {
	user, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	var req favoriteRequest
	if err := readJSON(w, r, &req); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	if _, found := toiletByID(req.ToiletID); !found {
		writeError(w, http.StatusBadRequest, "这个坑位不存在")
		return
	}
	var profile *ProfileResponse
	added := false
	if err := s.store.Update(func(db *model.DB) error {
		current := db.Users[user.ID]
		if current == nil {
			return store.ErrNotFound
		}
		for i, id := range current.Favorites {
			if id == req.ToiletID {
				current.Favorites = append(current.Favorites[:i], current.Favorites[i+1:]...)
				profile = buildProfile(db, current)
				return nil
			}
		}
		current.Favorites = append(current.Favorites, req.ToiletID)
		added = true
		profile = buildProfile(db, current)
		return nil
	}); err != nil {
		writeError(w, http.StatusInternalServerError, "收藏操作失败")
		return
	}
	message := "已取消收藏"
	if added {
		message = "已加入我的收藏"
	}
	writeJSON(w, http.StatusOK, ActionResponse{Profile: profile, Message: message})
}

func (s *Server) handleReviewLike(w http.ResponseWriter, r *http.Request) {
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
		var review *model.Review
		for _, item := range db.Reviews {
			if item.ID == id {
				review = item
				break
			}
		}
		if review == nil {
			return store.ErrNotFound
		}
		liked := !current.LikedReviews[id]
		if liked {
			current.LikedReviews[id] = true
			review.Likes++
		} else {
			delete(current.LikedReviews, id)
			if review.Likes > 0 {
				review.Likes--
			}
		}
		profile = buildProfile(db, current)
		return nil
	})
	if errors.Is(err, store.ErrNotFound) {
		writeError(w, http.StatusNotFound, "这条评价不存在")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "点赞失败")
		return
	}
	writeJSON(w, http.StatusOK, ActionResponse{Profile: profile, Message: "点赞已记录"})
}

func (s *Server) handleTaskClaim(w http.ResponseWriter, r *http.Request) {
	user, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	id := r.PathValue("id")
	var def *game.TaskDef
	for i := range game.TaskDefs {
		if game.TaskDefs[i].ID == id {
			def = &game.TaskDefs[i]
			break
		}
	}
	if def == nil {
		writeError(w, http.StatusNotFound, "没有这个任务")
		return
	}
	beforePoints := user.Intimacy
	var after *game.Level
	var profile *ProfileResponse
	err := s.store.Update(func(db *model.DB) error {
		current := db.Users[user.ID]
		if current == nil {
			return store.ErrNotFound
		}
		ensureDailyTasks(current)
		if hasString(current.Tasks.Claimed, id) {
			return errors.New("claimed")
		}
		if taskProgress(current, id) < def.Target {
			return errors.New("incomplete")
		}
		current.Tasks.Claimed = append(current.Tasks.Claimed, id)
		gain(current, def.Reward)
		after = levelUpBetween(beforePoints, current.Intimacy)
		profile = buildProfile(db, current)
		return nil
	})
	if err != nil {
		switch err.Error() {
		case "claimed":
			writeError(w, http.StatusConflict, "这个任务已经领过了")
		case "incomplete":
			writeError(w, http.StatusBadRequest, "任务还没完成，先去拉一趟")
		default:
			writeError(w, http.StatusInternalServerError, "领取失败")
		}
		return
	}
	writeJSON(w, http.StatusOK, ActionResponse{Profile: profile, LevelUp: after, Gained: def.Reward, Message: "任务奖励已到账"})
}

func (s *Server) handleNavigation(w http.ResponseWriter, r *http.Request) {
	user, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	var req navigationRequest
	if err := readJSON(w, r, &req); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	if _, found := toiletByID(req.ToiletID); !found {
		writeError(w, http.StatusBadRequest, "这个坑位不存在")
		return
	}
	beforePoints := user.Intimacy
	var after *game.Level
	var gained int
	var profile *ProfileResponse
	err := s.store.Update(func(db *model.DB) error {
		current := db.Users[user.ID]
		if current == nil {
			return store.ErrNotFound
		}
		ensureDailyTasks(current)
		if current.Tasks.Navigate < 1 {
			current.Tasks.Navigate = 1
			gain(current, 10)
			gained = 10
			after = levelUpBetween(beforePoints, current.Intimacy)
		}
		profile = buildProfile(db, current)
		return nil
	})
	if err != nil {
		writeError(w, http.StatusInternalServerError, "导航任务记录失败")
		return
	}
	message := "路线已规划"
	if gained > 0 {
		message = "首次导航 +10 头衔分，已规划最短路线"
	}
	writeJSON(w, http.StatusOK, ActionResponse{Profile: profile, LevelUp: after, Gained: gained, Message: message})
}

func (s *Server) handleShare(w http.ResponseWriter, r *http.Request) {
	user, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	var profile *ProfileResponse
	if err := s.store.Update(func(db *model.DB) error {
		current := db.Users[user.ID]
		if current == nil {
			return store.ErrNotFound
		}
		ensureDailyTasks(current)
		current.Tasks.Share = 1
		profile = buildProfile(db, current)
		return nil
	}); err != nil {
		writeError(w, http.StatusInternalServerError, "分享任务记录失败")
		return
	}
	writeJSON(w, http.StatusOK, ActionResponse{Profile: profile, Message: "分享任务已完成"})
}

func (s *Server) handleRewardClaim(w http.ResponseWriter, r *http.Request) {
	user, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	rewardID, err := strconv.Atoi(r.PathValue("id"))
	if err != nil {
		writeError(w, http.StatusBadRequest, "奖励编号不对")
		return
	}
	level := game.LevelFor(user.Intimacy)
	required := 0
	for _, reward := range game.RewardsFor(level, user.RewardsClaimed) {
		if reward.ID == rewardID {
			required = reward.RequiredLevel
			if reward.Claimed {
				writeError(w, http.StatusConflict, "这件补给已经领过了")
				return
			}
			if !reward.Ready {
				writeError(w, http.StatusForbidden, "头衔还不够，先攒头衔分")
				return
			}
		}
	}
	if required == 0 {
		writeError(w, http.StatusNotFound, "没有这个奖励")
		return
	}
	var profile *ProfileResponse
	if err := s.store.Update(func(db *model.DB) error {
		current := db.Users[user.ID]
		if current == nil {
			return store.ErrNotFound
		}
		current.RewardsClaimed = append(current.RewardsClaimed, rewardID)
		profile = buildProfile(db, current)
		return nil
	}); err != nil {
		writeError(w, http.StatusInternalServerError, "奖励领取失败")
		return
	}
	writeJSON(w, http.StatusOK, ActionResponse{Profile: profile, Message: "补给领取成功"})
}

func (s *Server) handlePetCare(w http.ResponseWriter, r *http.Request) {
	user, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	var req petCareRequest
	if err := readJSON(w, r, &req); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	result, valid := game.PetCare(req.Action)
	item, itemOK := game.PetItemForAction(req.Action)
	if !valid || !itemOK {
		writeError(w, http.StatusBadRequest, "这个动作壳壳还不会")
		return
	}
	var profile *ProfileResponse
	var gained int
	err := s.store.Update(func(db *model.DB) error {
		current := db.Users[user.ID]
		if current == nil {
			return store.ErrNotFound
		}
		stock := 0
		switch item.ID {
		case "snack":
			stock = current.PetInventory.Snack
		case "toy":
			stock = current.PetInventory.Toy
		case "bubble":
			stock = current.PetInventory.Bubble
		}
		if stock <= 0 {
			return errors.New("no-item")
		}
		switch item.ID {
		case "snack":
			current.PetInventory.Snack--
		case "toy":
			current.PetInventory.Toy--
		case "bubble":
			current.PetInventory.Bubble--
		}
		current.Pet.Exp += result.ExpDelta
		current.Pet.Hunger = game.Clamp(current.Pet.Hunger+result.HungerDelta, 0, 100)
		current.Pet.Mood = game.Clamp(current.Pet.Mood+result.MoodDelta, 0, 100)
		current.Pet.Clean = game.Clamp(current.Pet.Clean+result.CleanDelta, 0, 100)
		gained = result.ExpDelta
		profile = buildProfile(db, current)
		return nil
	})
	if err != nil {
		if err.Error() == "no-item" {
			writeError(w, http.StatusConflict, "背包里没有"+item.Name+"，先去壳壳小卖部用便便币兑换")
		} else {
			writeError(w, http.StatusInternalServerError, "照顾壳壳失败")
		}
		return
	}
	writeJSON(w, http.StatusOK, ActionResponse{Profile: profile, Gained: gained, Message: result.Message})
}

func (s *Server) handlePetShop(w http.ResponseWriter, r *http.Request) {
	user, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	var req petShopRequest
	if err := readJSON(w, r, &req); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	item, valid := game.PetShopItem(req.Item)
	if !valid {
		writeError(w, http.StatusBadRequest, "小卖部没有这个物品")
		return
	}
	var profile *ProfileResponse
	err := s.store.Update(func(db *model.DB) error {
		current := db.Users[user.ID]
		if current == nil {
			return store.ErrNotFound
		}
		if current.PetPoints < item.Cost {
			return errors.New("no-points")
		}
		current.PetPoints -= item.Cost
		switch item.ID {
		case "snack":
			current.PetInventory.Snack++
		case "toy":
			current.PetInventory.Toy++
		case "bubble":
			current.PetInventory.Bubble++
		}
		profile = buildProfile(db, current)
		return nil
	})
	if err != nil {
		if err.Error() == "no-points" {
			writeError(w, http.StatusConflict, "便便币不够。去不同厕所坚持打卡，坑位亲密度越高，赚得越多")
		} else {
			writeError(w, http.StatusInternalServerError, "兑换失败")
		}
		return
	}
	writeJSON(w, http.StatusOK, ActionResponse{Profile: profile, Message: "兑换成功：" + item.Name + " ×1"})
}

func (s *Server) handlePetRename(w http.ResponseWriter, r *http.Request) {
	user, ok := s.requireUser(w, r)
	if !ok {
		return
	}
	var req petRenameRequest
	if err := readJSON(w, r, &req); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}
	name := strings.TrimSpace(req.Name)
	if n := utf8.RuneCountInString(name); n < 1 || n > 8 {
		writeError(w, http.StatusBadRequest, "宠物的名字要 1–8 个字")
		return
	}
	var profile *ProfileResponse
	if err := s.store.Update(func(db *model.DB) error {
		current := db.Users[user.ID]
		if current == nil {
			return store.ErrNotFound
		}
		current.Pet.Name = name
		profile = buildProfile(db, current)
		return nil
	}); err != nil {
		writeError(w, http.StatusInternalServerError, "改名失败")
		return
	}
	writeJSON(w, http.StatusOK, ActionResponse{Profile: profile, Message: "名字已经写在小窝门口了"})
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

func toiletByID(id string) (model.Toilet, bool) {
	for _, toilet := range campus.Toilets {
		if toilet.ID == id {
			return toilet, true
		}
	}
	return model.Toilet{}, false
}
