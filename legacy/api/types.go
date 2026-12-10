//go:build legacy

package api

import (
	"fmt"
	"sort"
	"strings"
	"time"

	"naiwa/internal/campus"
	"naiwa/internal/game"
	"naiwa/internal/model"
)

const Version = "2.0.0"

type ProfileResponse struct {
	User          UserView            `json:"user"`
	Level         LevelView           `json:"level"`
	Zodiac        *game.Zodiac        `json:"zodiac,omitempty"`
	Reviews       []ReviewView        `json:"reviews"`
	Tasks         []game.TaskProgress `json:"tasks"`
	Badges        []game.Badge        `json:"badges"`
	Rewards       []game.Reward       `json:"rewards"`
	Pet           PetView             `json:"pet"`
	ToiletBonds   []ToiletBondView    `json:"toiletBonds"`
	PetItems      []game.PetItem      `json:"petItems"`
	Toilets       []model.Toilet      `json:"toilets"`
	Posts         []PostView          `json:"posts"`
	Notices       []campus.Notice     `json:"notices"`
	Services      []campus.Service    `json:"services"`
	Campus        CampusView          `json:"campus"`
	ClosestToilet model.Toilet        `json:"closestToilet"`
	Meta          MetaView            `json:"meta"`
}

type UserView struct {
	ID        string     `json:"id"`
	Name      string     `json:"name"`
	Handle    string     `json:"handle"`
	Account   string     `json:"account"`
	Signature string     `json:"signature"`
	AvatarID  string     `json:"avatarId"`
	Birthday  string     `json:"birthday,omitempty"`
	College   string     `json:"college,omitempty"`
	Campus    string     `json:"campus"`
	Joined    string     `json:"joined"`
	Intimacy  int        `json:"intimacy"`
	Streak    int        `json:"streak"`
	IsGuest   bool       `json:"isGuest"`
	Favorites []string   `json:"favorites"`
	Stats     game.Stats `json:"stats"`
}

type LevelView struct {
	Level     int         `json:"level"`
	Title     string      `json:"title"`
	Threshold int         `json:"threshold"`
	Icon      string      `json:"icon"`
	Desc      string      `json:"desc"`
	Perk      string      `json:"perk"`
	Next      *game.Level `json:"next,omitempty"`
	Progress  float64     `json:"progress"`
	Remaining int         `json:"remaining"`
}

type ReviewView struct {
	ID          string   `json:"id"`
	Toilet      string   `json:"toilet"`
	ToiletID    string   `json:"toiletId"`
	Area        string   `json:"area"`
	Distance    string   `json:"distance"`
	Rating      int      `json:"rating"`
	Tags        []string `json:"tags"`
	Text        string   `json:"text"`
	Date        string   `json:"date"`
	Img         string   `json:"img,omitempty"`
	ImgPosition string   `json:"imgPosition,omitempty"`
	Caption     string   `json:"caption,omitempty"`
	Likes       int      `json:"likes"`
	Liked       bool     `json:"liked"`
}

type PostView struct {
	ID          string `json:"id"`
	User        string `json:"user"`
	Badge       string `json:"badge"`
	AvatarEmoji string `json:"avatarEmoji"`
	AvatarBg    string `json:"avatarBg"`
	Time        string `json:"time"`
	Text        string `json:"text"`
	Img         string `json:"img,omitempty"`
	ImgPosition string `json:"imgPosition,omitempty"`
	ImgCaption  string `json:"imgCaption,omitempty"`
	Likes       int    `json:"likes"`
	Comments    int    `json:"comments"`
	Liked       bool   `json:"liked"`
}

type PetView struct {
	Name          string             `json:"name"`
	Exp           int                `json:"exp"`
	Stage         game.PetStage      `json:"stage"`
	StageProgress int                `json:"stageProgress"`
	Hunger        int                `json:"hunger"`
	Mood          int                `json:"mood"`
	Clean         int                `json:"clean"`
	Points        int                `json:"points"`
	DailyEarned   int                `json:"dailyEarned"`
	Inventory     model.PetInventory `json:"inventory"`
}

type ToiletBondView struct {
	ToiletID      string `json:"toiletId"`
	Name          string `json:"name"`
	Landmark      string `json:"landmark"`
	Intimacy      int    `json:"intimacy"`
	Level         int    `json:"level"`
	Title         string `json:"title"`
	NextThreshold int    `json:"nextThreshold,omitempty"`
	Progress      int    `json:"progress"`
	Checkins      int    `json:"checkins"`
	Streak        int    `json:"streak"`
	LastCheckin   string `json:"lastCheckin,omitempty"`
	TodayChecked  bool   `json:"todayChecked"`
}

type CampusView struct {
	Name     string `json:"name"`
	Short    string `json:"short"`
	Address  string `json:"address"`
	Academic string `json:"academic"`
	Note     string `json:"note"`
}

type MetaView struct {
	Version   string `json:"version"`
	ServerNow string `json:"serverNow"`
	Year      int    `json:"year"`
}

type ActionResponse struct {
	Profile *ProfileResponse `json:"profile,omitempty"`
	LevelUp *game.Level      `json:"levelUp,omitempty"`
	Gained  int              `json:"gained,omitempty"`
	Message string           `json:"message,omitempty"`
}

type ErrorResponse struct {
	Error string `json:"error"`
}

func buildProfile(db *model.DB, user *model.User) *ProfileResponse {
	stats := statsFor(db, user)
	tasks := dailyTaskState(user)
	level := game.LevelFor(user.Intimacy)
	next := game.NextLevel(level)
	progress := 100.0
	remaining := 0
	if next != nil {
		span := next.Threshold - level.Threshold
		if span > 0 {
			progress = float64(user.Intimacy-level.Threshold) / float64(span) * 100
			if progress > 100 {
				progress = 100
			}
			if progress < 0 {
				progress = 0
			}
		}
		remaining = next.Threshold - user.Intimacy
		if remaining < 0 {
			remaining = 0
		}
	}
	zodiac, _ := game.ZodiacForDate(user.BirthDate)
	reviews := reviewsFor(db, user)
	posts := postsFor(db, user)
	petStage := game.PetStageFor(user.Pet.Exp)
	_, _, petProgress := game.PetLevelProgress(user.Pet.Exp)
	dailyEarned := 0
	if user.PetEarnDate == time.Now().Format("2006-01-02") {
		dailyEarned = user.PetDailyEarned
	}
	closest := campus.Toilets[0]
	for _, toilet := range campus.Toilets {
		if toilet.Distance < closest.Distance {
			closest = toilet
		}
	}
	return &ProfileResponse{
		User: UserView{
			ID: user.ID, Name: user.Nickname, Handle: user.Handle, Account: user.Account,
			Signature: user.Signature, AvatarID: user.AvatarID, Birthday: user.BirthDate,
			College: user.College, Campus: user.Campus, Joined: shortDate(user.CreatedAt),
			Intimacy: user.Intimacy, Streak: user.Streak, IsGuest: user.IsGuest, Favorites: user.Favorites, Stats: stats,
		},
		Level: LevelView{
			Level: level.Level, Title: level.Title, Threshold: level.Threshold,
			Icon: level.Icon, Desc: level.Desc, Perk: level.Perk,
			Next: next, Progress: progress, Remaining: remaining,
		},
		Zodiac:  zodiac,
		Reviews: reviews,
		Tasks: game.TasksFor(&game.TaskStateView{
			Checkin: tasks.Checkin, Review: tasks.Review,
			Navigate: tasks.Navigate, Share: tasks.Share, Claimed: tasks.Claimed,
		}),
		Badges:  game.BadgesFor(stats, user.Intimacy, user.Checkins),
		Rewards: game.RewardsFor(level, user.RewardsClaimed),
		Pet: PetView{
			Name: user.Pet.Name, Exp: user.Pet.Exp, Stage: petStage, StageProgress: petProgress,
			Hunger: user.Pet.Hunger, Mood: user.Pet.Mood, Clean: user.Pet.Clean,
			Points: user.PetPoints, DailyEarned: dailyEarned, Inventory: user.PetInventory,
		},
		ToiletBonds:   toiletBondViews(user),
		PetItems:      game.PetShopItems,
		Toilets:       campus.Toilets,
		Posts:         posts,
		Notices:       campus.Notices,
		Services:      campus.Services,
		Campus:        CampusView{campus.Name, campus.Short, campus.Address, campus.Academic, campus.Note},
		ClosestToilet: closest,
		Meta:          MetaView{Version: Version, ServerNow: time.Now().Format(time.RFC3339), Year: time.Now().Year()},
	}
}

func toiletBondViews(user *model.User) []ToiletBondView {
	today := time.Now().Format("2006-01-02")
	out := make([]ToiletBondView, 0, len(user.ToiletBonds))
	for toiletID, bond := range user.ToiletBonds {
		if bond == nil {
			continue
		}
		toilet, ok := toiletByID(toiletID)
		if !ok {
			continue
		}
		level := game.BondLevelFor(bond.Intimacy)
		next := game.NextBondLevel(level)
		nextThreshold := 0
		progress := 100
		if next != nil {
			nextThreshold = next.Threshold
			span := next.Threshold - level.Threshold
			if span > 0 {
				progress = (bond.Intimacy - level.Threshold) * 100 / span
				if progress < 0 {
					progress = 0
				}
				if progress > 100 {
					progress = 100
				}
			}
		}
		out = append(out, ToiletBondView{
			ToiletID: toilet.ID, Name: toilet.Name, Landmark: toilet.Landmark,
			Intimacy: bond.Intimacy, Level: level.Level, Title: level.Title,
			NextThreshold: nextThreshold, Progress: progress, Checkins: bond.Checkins,
			Streak: bond.Streak, LastCheckin: bond.LastCheckin, TodayChecked: bond.LastCheckin == today,
		})
	}
	sort.SliceStable(out, func(i, j int) bool { return out[i].Intimacy > out[j].Intimacy })
	return out
}

func statsFor(db *model.DB, user *model.User) game.Stats {
	stats := game.Stats{Checkins: user.Checkins, Likes: user.BonusLikes}
	for _, review := range db.Reviews {
		if review.UserID == user.ID {
			stats.Reviews++
			stats.Likes += review.Likes
		}
	}
	return stats
}

func reviewsFor(db *model.DB, user *model.User) []ReviewView {
	items := make([]*model.Review, 0, len(db.Reviews))
	for _, review := range db.Reviews {
		if review.UserID == user.ID {
			items = append(items, review)
		}
	}
	sort.SliceStable(items, func(i, j int) bool {
		return sortTime(items[i].CreatedAt) > sortTime(items[j].CreatedAt)
	})
	out := make([]ReviewView, 0, len(items))
	for _, review := range items {
		out = append(out, ReviewView{
			ID: review.ID, Toilet: review.ToiletName, ToiletID: review.ToiletID, Area: review.Area,
			Distance: fmt.Sprintf("%dm", review.Distance), Rating: review.Rating, Tags: review.Tags,
			Text: review.Text, Date: reviewDate(review.CreatedAt), Img: review.Image,
			ImgPosition: review.ImgPosition, Caption: review.Caption, Likes: review.Likes,
			Liked: user.LikedReviews[review.ID],
		})
	}
	return out
}

func postsFor(db *model.DB, user *model.User) []PostView {
	items := append([]*model.Post(nil), db.Posts...)
	sort.SliceStable(items, func(i, j int) bool {
		return sortTime(items[i].CreatedAt) > sortTime(items[j].CreatedAt)
	})
	out := make([]PostView, 0, len(items))
	for _, post := range items {
		out = append(out, PostView{
			ID: post.ID, User: post.UserName, Badge: post.UserBadge,
			AvatarEmoji: post.AvatarEmoji, AvatarBg: post.AvatarBg, Time: relativeTime(post.CreatedAt),
			Text: post.Text, Img: post.Image, ImgPosition: post.ImgPosition, ImgCaption: post.Caption,
			Likes: post.Likes, Comments: post.Comments, Liked: user.LikedPosts[post.ID],
		})
	}
	return out
}

func sortTime(raw string) int64 {
	t, err := time.Parse(time.RFC3339, raw)
	if err != nil {
		return 0
	}
	return t.Unix()
}

func reviewDate(raw string) string {
	t, err := time.Parse(time.RFC3339, raw)
	if err != nil {
		return raw
	}
	return t.Format("01-02 15:04")
}

func shortDate(raw string) string {
	if len(raw) >= 10 {
		return raw[:10]
	}
	return raw
}

func relativeTime(raw string) string {
	t, err := time.Parse(time.RFC3339, raw)
	if err != nil {
		return raw
	}
	diff := time.Since(t)
	switch {
	case diff < time.Minute:
		return "刚刚"
	case diff < time.Hour:
		return fmt.Sprintf("%d 分钟前", int(diff.Minutes()))
	case diff < 24*time.Hour:
		return fmt.Sprintf("%d 小时前", int(diff.Hours()))
	case diff < 48*time.Hour:
		return "昨天"
	default:
		return t.Format("01-02")
	}
}

func dailyTaskState(user *model.User) model.TaskState {
	today := time.Now().Format("2006-01-02")
	if user.TaskDate != today {
		return model.TaskState{Claimed: []string{}}
	}
	if user.Tasks.Claimed == nil {
		user.Tasks.Claimed = []string{}
	}
	return user.Tasks
}

func ensureDailyTasks(user *model.User) bool {
	today := time.Now().Format("2006-01-02")
	if user.TaskDate == today {
		return false
	}
	user.TaskDate = today
	user.Tasks = model.TaskState{Claimed: []string{}}
	return true
}

func gain(user *model.User, points int) {
	if points <= 0 {
		return
	}
	// Head XP only affects the user's title track. The beetle grows only when
	// the user spends items earned from a specific toilet's check-ins.
	user.Intimacy += points
}

func earnPetCoins(user *model.User, coins int) {
	if coins <= 0 {
		return
	}
	today := time.Now().Format("2006-01-02")
	if user.PetEarnDate != today {
		user.PetEarnDate = today
		user.PetDailyEarned = 0
	}
	user.PetPoints += coins
	user.PetDailyEarned += coins
}

func levelUpBetween(beforePoints, afterPoints int) *game.Level {
	before := game.LevelFor(beforePoints)
	after := game.LevelFor(afterPoints)
	if after.Level > before.Level {
		return &after
	}
	return nil
}

func initials(name string) string {
	runes := []rune(strings.TrimSpace(name))
	if len(runes) == 0 {
		return "🐸"
	}
	if len(runes) > 2 {
		runes = runes[:2]
	}
	return string(runes)
}
