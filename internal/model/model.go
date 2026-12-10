package model

// User is the persisted account record. Password material is never sent to the client.
type User struct {
	ID              string                 `json:"id"`
	Account         string                 `json:"account"`
	Nickname        string                 `json:"nickname"`
	Handle          string                 `json:"handle"`
	PasswordHash    string                 `json:"passwordHash,omitempty"`
	PasswordSalt    string                 `json:"passwordSalt,omitempty"`
	Signature       string                 `json:"signature"`
	AvatarID        string                 `json:"avatarId"`
	BirthDate       string                 `json:"birthDate,omitempty"`
	College         string                 `json:"college,omitempty"`
	Campus          string                 `json:"campus"`
	Intimacy        int                    `json:"intimacy"`
	Checkins        int                    `json:"checkins"`
	BonusLikes      int                    `json:"bonusLikes"`
	Streak          int                    `json:"streak"`
	LastCheckinDate string                 `json:"lastCheckinDate,omitempty"`
	TaskDate        string                 `json:"taskDate,omitempty"`
	CreatedAt       string                 `json:"createdAt"`
	LastLoginAt     string                 `json:"lastLoginAt"`
	IsGuest         bool                   `json:"isGuest,omitempty"`
	Tasks           TaskState              `json:"tasks"`
	RewardsClaimed  []int                  `json:"rewardsClaimed"`
	LikedReviews    map[string]bool        `json:"likedReviews"`
	LikedPosts      map[string]bool        `json:"likedPosts"`
	ToiletBonds     map[string]*ToiletBond `json:"toiletBonds"`
	Favorites       []string               `json:"favorites"`
	Pet             Pet                    `json:"pet"`
	PetPoints       int                    `json:"petPoints"`
	PetInventory    PetInventory           `json:"petInventory"`
	PetEarnDate     string                 `json:"petEarnDate,omitempty"`
	PetDailyEarned  int                    `json:"petDailyEarned"`
}

// ToiletBond is the user's relationship with one specific toilet. Repeated
// check-ins at the same place build a separate, visible intimacy track.
type ToiletBond struct {
	Intimacy    int    `json:"intimacy"`
	Checkins    int    `json:"checkins"`
	Streak      int    `json:"streak"`
	LastCheckin string `json:"lastCheckin,omitempty"`
}

type PetInventory struct {
	Snack  int `json:"snack"`
	Toy    int `json:"toy"`
	Bubble int `json:"bubble"`
}

type TaskState struct {
	Checkin  int      `json:"checkin"`
	Review   int      `json:"review"`
	Navigate int      `json:"navigate"`
	Share    int      `json:"share"`
	Claimed  []string `json:"claimed"`
}

type Pet struct {
	Name   string `json:"name"`
	Exp    int    `json:"exp"`
	Hunger int    `json:"hunger"`
	Mood   int    `json:"mood"`
	Clean  int    `json:"clean"`
}

type Review struct {
	ID          string   `json:"id"`
	UserID      string   `json:"userId"`
	UserName    string   `json:"userName"`
	UserAvatar  string   `json:"userAvatar"`
	ToiletID    string   `json:"toiletId"`
	ToiletName  string   `json:"toiletName"`
	Area        string   `json:"area"`
	Distance    int      `json:"distance"`
	Rating      int      `json:"rating"`
	Tags        []string `json:"tags"`
	Text        string   `json:"text"`
	Image       string   `json:"image,omitempty"`
	ImgPosition string   `json:"imgPosition,omitempty"`
	Caption     string   `json:"caption,omitempty"`
	CreatedAt   string   `json:"createdAt"`
	Likes       int      `json:"likes"`
}

type Post struct {
	ID          string `json:"id"`
	UserID      string `json:"userId"`
	UserName    string `json:"userName"`
	UserBadge   string `json:"userBadge"`
	AvatarEmoji string `json:"avatarEmoji"`
	AvatarBg    string `json:"avatarBg"`
	Text        string `json:"text"`
	Image       string `json:"image,omitempty"`
	ImgPosition string `json:"imgPosition,omitempty"`
	Caption     string `json:"caption,omitempty"`
	Likes       int    `json:"likes"`
	Comments    int    `json:"comments"`
	CreatedAt   string `json:"createdAt"`
}

// Toilet is the shared contract for the facilities module. The front-end map,
// profile check-ins and teammates' data import should all use these fields.
type Toilet struct {
	ID             string   `json:"id"`
	Name           string   `json:"name"`
	Landmark       string   `json:"landmark"`
	Area           string   `json:"area"`
	Building       string   `json:"building"`
	Floor          string   `json:"floor"`
	Distance       int      `json:"distance"`
	Rating         float64  `json:"rating"`
	ReviewCount    int      `json:"reviewCount"`
	Stalls         int      `json:"stalls"`
	HasPaper       bool     `json:"hasPaper"`
	Accessible     bool     `json:"accessible"`
	Open24h        bool     `json:"open24h"`
	BabyRoom       bool     `json:"babyRoom"`
	OpenHours      string   `json:"openHours"`
	Tags           []string `json:"tags"`
	Notes          string   `json:"notes"`
	Image          string   `json:"image,omitempty"`
	Photos         []string `json:"photos,omitempty"`         // 队友 A：图片导航
	FloorPlan      string   `json:"floorPlan,omitempty"`      // 队友 A：楼层图 URL
	AccessibleType string   `json:"accessibleType,omitempty"` // 普通 / 无障碍 / 母婴 / 家庭
	X              float64  `json:"x"`
	Y              float64  `json:"y"`
	Report         string   `json:"report,omitempty"`
	UpdatedAt      string   `json:"updatedAt,omitempty"`
}

type DB struct {
	Version  int               `json:"version"`
	Users    map[string]*User  `json:"users"`
	Accounts map[string]string `json:"accounts"`
	Reviews  []*Review         `json:"reviews"`
	Posts    []*Post           `json:"posts"`
}
