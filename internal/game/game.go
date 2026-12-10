package game

import "strings"

type Level struct {
	Level     int    `json:"level"`
	Title     string `json:"title"`
	Threshold int    `json:"threshold"`
	Icon      string `json:"icon"`
	Desc      string `json:"desc"`
	Perk      string `json:"perk"`
}

var Levels = []Level{
	{1, "初来乍到", 0, "🌱", "刚刚注册，导航还停在“家”，最近的厕所靠缘分。", "解锁「奶屎·幼体」"},
	{2, "寻寻觅觅", 120, "🧭", "开始认真研究每一栋楼的厕所分布，路过洗手间会多看一眼。", "解锁「摊手奶蛙」"},
	{3, "茅塞顿开", 280, "💡", "第一次成功打卡，世界观被冲开，开始给坑位写小作文。", "解锁「沉思鼠蛙」"},
	{4, "飞沙走石", 520, "🌀", "打卡成瘾，走路都带风。厕所门一开，你就知道纸还剩多少。", "解锁「比耶奶蛙」"},
	{5, "喷射战士", 800, "🚀", "关键时刻总能找到坑位，评价区常驻，被厕友称为“人形导航”。", "解锁「雷霆奶屎王」"},
	{6, "雷霆厕王", 1200, "⚡", "厕所大粉，一呼百应。你的一句“这里没纸”，能让半栋楼沉默。", "解锁「天使奶蛙」与「害羞奶蛙」"},
	{7, "奶蛙守护者", 1800, "👑", "最高荣誉。头像框变成金色，厕所见了你都自动冲水。", "解锁「奶屎圣体」「油画奶蛙」与金色头像框"},
}

func LevelFor(points int) Level {
	current := Levels[0]
	for _, level := range Levels {
		if points >= level.Threshold {
			current = level
		}
	}
	return current
}

func NextLevel(current Level) *Level {
	for _, level := range Levels {
		if level.Level == current.Level+1 {
			copy := level
			return &copy
		}
	}
	return nil
}

var AvatarLevels = map[string]int{
	"milk-poop":       1,
	"frog-wave":       2,
	"frog-think":      3,
	"frog-peace":      4,
	"milk-poop-king":  5,
	"frog-angel":      6,
	"frog-shy":        6,
	"milk-poop-saint": 7,
	"frog-paint":      7,
}

func AvatarUnlocked(id string, level Level) bool {
	required, ok := AvatarLevels[id]
	if !ok {
		return false
	}
	return level.Level >= required
}

type TaskDef struct {
	ID     string `json:"id"`
	Icon   string `json:"icon"`
	Title  string `json:"title"`
	Desc   string `json:"desc"`
	Reward int    `json:"reward"`
	Target int    `json:"target"`
	Action string `json:"action"`
	Unit   string `json:"unit"`
}

var TaskDefs = []TaskDef{
	{"checkin", "🚽", "完成一次如厕打卡", "在校园内任意厕所留下今日足迹", 20, 1, "checkin", "次"},
	{"review", "✍️", "写一条有味道的评价", "至少 10 个字，奶蛙会认真阅读", 30, 1, "checkin", "条"},
	{"navigate", "🧭", "使用一次寻厕导航", "让奶蛙带你走最短的那条路", 10, 1, "go-map", "次"},
	{"share", "📣", "把主页分享给厕友", "邀请一位同样有需要的人", 15, 1, "invite", "人"},
}

type TaskProgress struct {
	TaskDef
	Progress int  `json:"progress"`
	Claimed  bool `json:"claimed"`
	CanClaim bool `json:"canClaim"`
}

func TasksFor(user *TaskStateView) []TaskProgress {
	values := map[string]int{
		"checkin":  user.Checkin,
		"review":   user.Review,
		"navigate": user.Navigate,
		"share":    user.Share,
	}
	claimed := map[string]bool{}
	for _, id := range user.Claimed {
		claimed[id] = true
	}
	out := make([]TaskProgress, 0, len(TaskDefs))
	for _, def := range TaskDefs {
		progress := values[def.ID]
		if progress > def.Target {
			progress = def.Target
		}
		out = append(out, TaskProgress{
			TaskDef:  def,
			Progress: progress,
			Claimed:  claimed[def.ID],
			CanClaim: progress >= def.Target && !claimed[def.ID],
		})
	}
	return out
}

type TaskStateView struct {
	Checkin, Review, Navigate, Share int
	Claimed                          []string
}

type Stats struct {
	Checkins int `json:"checkins"`
	Likes    int `json:"likes"`
	Reviews  int `json:"reviews"`
}

type Badge struct {
	ID       string `json:"id"`
	Name     string `json:"name"`
	Icon     string `json:"icon"`
	Bg       string `json:"bg"`
	Desc     string `json:"desc"`
	Hint     string `json:"hint"`
	Unlocked bool   `json:"unlocked"`
	Progress int    `json:"progress"`
	Target   int    `json:"target"`
}

var badgeDefs = []Badge{
	{"torrent", "一泻千里", "🌪️", "#ffe08c", "使用导航距离功能超过 50 次。你是真把奶蛙当高德用。", "已达成 · 导航里程可绕操场 6 圈", false, 0, 50},
	{"clean", "净坛使者", "🧻", "#dcebcb", "评价中累计 5 次提到“干净”“纸多”“镜子亮”。", "已达成 · 校园卫生守护神", false, 0, 5},
	{"burst", "憋不住了", "🥵", "#ffd0c2", "距离厕所直线距离小于 10 米时点击了导航。", "已达成 · 那 10 米，走了很久", false, 0, 1},
	{"remote", "所到之处", "🏚️", "#d8e5df", "在全校最偏僻的厕所完成打卡，并成功活着回来。", "已达成 · 地点：北门废弃澡堂旁", false, 0, 1},
	{"thunder", "雷霆厕王", "⚡", "#ffe69c", "累计获赞达到 500，成为厕所界有一定话语权的人。", "继续产出高质量评价，还差一些赞", false, 0, 500},
	{"saint", "奶屎圣体", "💩", "#e8d7ff", "头衔积分达到 1200，解锁传说级奶屎形态。", "多打卡、多评价、少憋着", false, 0, 1200},
	{"fish", "摸鱼大师", "🐟", "#cde8e8", "在工作日下午完成 8 次厕所打卡，且每次停留超过 15 分钟。", "建议避开辅导员巡楼时间", false, 0, 8},
	{"paper", "纸短情长", "🧻", "#ffe0e0", "累计借出或被借纸 3 次，建立深厚的厕友情。", "纸是流动的爱", false, 0, 3},
}

func BadgesFor(stats Stats, points int, checkins int) []Badge {
	out := make([]Badge, 0, len(badgeDefs))
	for _, def := range badgeDefs {
		b := def
		switch b.ID {
		case "torrent":
			b.Progress = min(50, 5+stats.Checkins*4)
			b.Unlocked = stats.Checkins > 0
		case "clean":
			b.Progress = min(5, stats.Reviews)
			b.Unlocked = stats.Reviews >= 5
		case "burst":
			if stats.Checkins > 0 {
				b.Progress = 1
				b.Unlocked = true
			}
		case "remote":
			if stats.Checkins > 0 {
				b.Progress = 1
				b.Unlocked = true
			}
		case "thunder":
			b.Progress = min(500, stats.Likes)
			b.Unlocked = stats.Likes >= 500
		case "saint":
			b.Progress = min(1200, points)
			b.Unlocked = points >= 1200
		case "fish":
			b.Progress = min(8, checkins/2)
			b.Unlocked = b.Progress >= 8
			if b.Unlocked {
				b.Hint = "已达成 · 你是真正的摸鱼大师"
			}
		case "paper":
			b.Progress = 2
			b.Unlocked = false
		}
		out = append(out, b)
	}
	return out
}

type Reward struct {
	ID            int    `json:"id"`
	Icon          string `json:"icon"`
	Title         string `json:"title"`
	Desc          string `json:"desc"`
	RequiredLevel int    `json:"requiredLevel"`
	Claimed       bool   `json:"claimed"`
	Ready         bool   `json:"ready"`
}

var rewardDefs = []Reward{
	{1, "🧻", "加厚厕纸 × 3 包", "奶蛙联名，湿水不易破", 3, false, false},
	{2, "🎧", "隔音耳塞 · 坑位限定", "屏蔽隔壁短视频外放", 5, false, false},
	{3, "🖼️", "雷霆头像框", "金色动态光环，进圈自带回响", 5, false, false},
}

func RewardsFor(level Level, claimed []int) []Reward {
	claimedMap := map[int]bool{}
	for _, id := range claimed {
		claimedMap[id] = true
	}
	out := make([]Reward, 0, len(rewardDefs))
	for _, def := range rewardDefs {
		r := def
		r.Claimed = claimedMap[def.ID]
		r.Ready = level.Level >= def.RequiredLevel && !r.Claimed
		out = append(out, r)
	}
	return out
}

type PetStage struct {
	Stage     int    `json:"stage"`
	Name      string `json:"name"`
	Subtitle  string `json:"subtitle"`
	Threshold int    `json:"threshold"`
	Next      int    `json:"next,omitempty"`
	Image     string `json:"image"`
	Desc      string `json:"desc"`
}

var PetStages = []PetStage{
	{1, "蛋期", "一颗还在做梦的奶屎蛋", 0, 80, "assets/pet/stage-1.svg", "壳壳还在蛋里打呼噜，偶尔传出“咕”的一声。"},
	{2, "幼虫期", "白白胖胖的干饭蛴螬", 80, 220, "assets/pet/stage-2.svg", "它已经学会推着小球满屋跑了，虽然经常撞到墙。"},
	{3, "蛹期", "金壳包裹的睡美人", 220, 480, "assets/pet/stage-3.svg", "正在重组身体，顺便思考虫生。不要打扰它。"},
	{4, "成虫期", "戴红围巾的推粪小队长", 480, 900, "assets/pet/stage-4.svg", "壳壳正式上岗，负责把今天的坏心情推走。"},
	{5, "王期", "雷霆壳王·本校区推粪冠军", 900, 0, "assets/pet/stage-5.svg", "它加冕了。所有坑位都为它让路，至少它自己是这么认为的。"},
}

func PetStageFor(exp int) PetStage {
	current := PetStages[0]
	for _, stage := range PetStages {
		if exp >= stage.Threshold {
			current = stage
		}
	}
	return current
}

func PetLevelProgress(exp int) (current, target, percent int) {
	stage := PetStageFor(exp)
	if stage.Next == 0 {
		return stage.Threshold, stage.Threshold, 100
	}
	span := stage.Next - stage.Threshold
	got := exp - stage.Threshold
	if span <= 0 {
		return stage.Threshold, stage.Next, 100
	}
	return stage.Threshold, stage.Next, got * 100 / span
}

type CareResult struct {
	ExpDelta    int    `json:"expDelta"`
	HungerDelta int    `json:"hungerDelta"`
	MoodDelta   int    `json:"moodDelta"`
	CleanDelta  int    `json:"cleanDelta"`
	Message     string `json:"message"`
}

func PetCare(action string) (CareResult, bool) {
	switch strings.ToLower(action) {
	case "feed":
		return CareResult{8, 15, 3, -4, "壳壳吃下了一颗香喷喷的奶屎球，并打了个嗝。"}, true
	case "play":
		return CareResult{6, -4, 15, -4, "你陪壳壳推了十分钟球，它快乐得原地转圈。"}, true
	case "clean":
		return CareResult{5, 0, 2, 25, "壳壳的壳被擦得发亮，能看到自己的倒影。"}, true
	default:
		return CareResult{}, false
	}
}

type BondLevel struct {
	Level     int    `json:"level"`
	Title     string `json:"title"`
	Threshold int    `json:"threshold"`
}

var BondLevels = []BondLevel{
	{1, "点头之交", 0},
	{2, "眼熟厕友", 20},
	{3, "熟客", 60},
	{4, "老坑友", 120},
	{5, "本命坑", 200},
}

func BondLevelFor(intimacy int) BondLevel {
	current := BondLevels[0]
	for _, level := range BondLevels {
		if intimacy >= level.Threshold {
			current = level
		}
	}
	return current
}

func NextBondLevel(current BondLevel) *BondLevel {
	for _, level := range BondLevels {
		if level.Level == current.Level+1 {
			copy := level
			return &copy
		}
	}
	return nil
}

func BondGain(streak int) int {
	gain := 10 + streak*2
	if gain > 20 {
		gain = 20
	}
	return gain
}

// CoinsForBond converts a first daily check-in into the currency used to buy
// the three pet-care items. Longer streaks and closer bonds pay more.
func CoinsForBond(streak int, intimacy int) int {
	coins := 1
	if streak >= 3 {
		coins++
	}
	if BondLevelFor(intimacy).Level >= 3 {
		coins++
	}
	if coins > 3 {
		coins = 3
	}
	return coins
}

type PetItem struct {
	ID     string `json:"id"`
	Action string `json:"action"`
	Name   string `json:"name"`
	Icon   string `json:"icon"`
	Desc   string `json:"desc"`
	Cost   int    `json:"cost"`
}

var PetShopItems = []PetItem{
	{"snack", "feed", "奶屎球", "🍡", "投喂用。香喷喷，壳壳最爱。", 1},
	{"toy", "play", "逗虫棒", "🎾", "陪玩用。推球十分钟，快乐一整天。", 1},
	{"bubble", "clean", "泡泡刷", "🫧", "清洁用。把壳擦到能照镜子。", 1},
}

func PetItemForAction(action string) (PetItem, bool) {
	for _, item := range PetShopItems {
		if item.Action == action {
			return item, true
		}
	}
	return PetItem{}, false
}

func PetShopItem(id string) (PetItem, bool) {
	for _, item := range PetShopItems {
		if item.ID == id {
			return item, true
		}
	}
	return PetItem{}, false
}

func min(a, b int) int {
	if a < b {
		return a
	}
	return b
}

func Clamp(value, low, high int) int {
	if value < low {
		return low
	}
	if value > high {
		return high
	}
	return value
}
