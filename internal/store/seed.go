package store

import (
	"fmt"
	"time"

	"naiwa/internal/model"
	"naiwa/internal/security"
)

const demoID = "u_demo"

func Seed() (*model.DB, error) {
	salt, hash, err := security.HashPassword("123456")
	if err != nil {
		return nil, err
	}
	demo := &model.User{
		ID: "u_demo", Account: "shibajun", Nickname: "拉屎大王", Handle: "poop_king_0412",
		PasswordHash: hash, PasswordSalt: salt,
		Signature: "已为 12 个坑位留下足迹，仍在寻找梦中情厕。",
		AvatarID:  "frog-peace", BirthDate: "2005-09-17", College: "新闻与传播学院",
		Campus: "前湖校区 · 北院", Intimacy: 750, Checkins: 12, BonusLikes: 0, Streak: 7,
		LastCheckinDate: time.Now().AddDate(0, 0, -1).Format("2006-01-02"),
		TaskDate:        time.Now().Format("2006-01-02"),
		CreatedAt:       "2026-08-12", LastLoginAt: time.Now().Format(time.RFC3339),
		Tasks: model.TaskState{
			Checkin: 0, Review: 0, Navigate: 0, Share: 0,
			Claimed: []string{},
		},
		RewardsClaimed: []int{},
		LikedReviews:   map[string]bool{"r2": true},
		LikedPosts:     map[string]bool{"p3": true},
		ToiletBonds: map[string]*model.ToiletBond{
			"t-main": {
				Intimacy: 70, Checkins: 4, Streak: 3,
				LastCheckin: time.Now().AddDate(0, 0, -1).Format("2006-01-02"),
			},
			"t-library": {
				Intimacy: 28, Checkins: 2, Streak: 1,
				LastCheckin: time.Now().AddDate(0, 0, -2).Format("2006-01-02"),
			},
			"t-hospital": {
				Intimacy: 12, Checkins: 1, Streak: 1,
				LastCheckin: time.Now().AddDate(0, 0, -6).Format("2006-01-02"),
			},
		},
		Pet: model.Pet{
			Name: "壳壳", Exp: 540, Hunger: 72, Mood: 80, Clean: 61,
		},
		Favorites:      []string{"t-main", "t-library", "t-hospital"},
		PetPoints:      4,
		PetInventory:   model.PetInventory{Snack: 1, Toy: 1, Bubble: 1},
		PetEarnDate:    time.Now().Format("2006-01-02"),
		PetDailyEarned: 0,
	}

	now := time.Now()
	reviews := []*model.Review{
		{
			ID: "r1", UserID: demoID, UserName: demo.Nickname, UserAvatar: demo.AvatarID,
			ToiletID: "t-main", ToiletName: "主教学楼 1F 东侧公厕", Area: "智慧之眼 · 一层东侧走廊",
			Distance: 90, Rating: 5, Tags: []string{"有纸", "干净", "镜子亮"},
			Text:  "里面打扫得挺干净，地面没啥水迹，洗手台镜子也亮，纸盒里还有纸。唯一缺点：香得有点像酒店大堂，拉屎拉出了出差的感觉。",
			Image: "assets/images/frog-angel-card.webp", ImgPosition: "center 35%", Caption: "配图：奶蛙安详微笑",
			CreatedAt: now.Add(-3 * time.Hour).Format(time.RFC3339), Likes: 128,
		},
		{
			ID: "r2", UserID: demoID, UserName: demo.Nickname, UserAvatar: demo.AvatarID,
			ToiletID: "t-library", ToiletName: "图书馆 2F 西侧卫生间", Area: "正气广场旁 · 二层西侧",
			Distance: 210, Rating: 4, Tags: []string{"有纸", "安静", "镜子亮"},
			Text:  "靠窗那个位置能看到香樟树，阳光洒下来的时候，我短暂地原谅了考试周。隔间门锁是新换的，推门时有一种开盲盒的仪式感。",
			Image: "assets/images/frog-pair-card.webp", ImgPosition: "center 32%", Caption: "配图：和隔壁坑友面面相觑",
			CreatedAt: now.Add(-26 * time.Hour).Format(time.RFC3339), Likes: 96,
		},
		{
			ID: "r3", UserID: demoID, UserName: demo.Nickname, UserAvatar: demo.AvatarID,
			ToiletID: "t-lake", ToiletName: "润溪湖 · 植物园公共卫生间", Area: "润溪湖东岸 · 植物园入口",
			Distance: 840, Rating: 3, Tags: []string{"风景好", "无纸", "夜间照明"},
			Text:  "风水是真的好，窗外一片绿，属于精神天堂、物质地狱。纸盒是空的，晚上路灯还有点暗，建议自带纸和室友。",
			Image: "assets/images/frog-point-card.webp", ImgPosition: "center 30%", Caption: "配图：奶蛙指路，但没指纸",
			CreatedAt: now.Add(-4 * 24 * time.Hour).Format(time.RFC3339), Likes: 66,
		},
		{
			ID: "r4", UserID: demoID, UserName: demo.Nickname, UserAvatar: demo.AvatarID,
			ToiletID: "t-hospital", ToiletName: "校医院 1F 无障碍卫生间", Area: "环游车校医院站旁 · 一层",
			Distance: 470, Rating: 5, Tags: []string{"无障碍", "24h", "有洗手液"},
			Text:      "空间宽敞，扶手和紧急按钮都是好的，洗手液也是正经牌子。奶蛙认证：本校区目前最有安全感的坑位。",
			CreatedAt: now.Add(-6 * 24 * time.Hour).Format(time.RFC3339), Likes: 42,
		},
		{
			ID: "r5", UserID: demoID, UserName: demo.Nickname, UserAvatar: demo.AvatarID,
			ToiletID: "t-canteen3", ToiletName: "第三食堂 1F 北侧公厕", Area: "前湖北院 · 食堂一层北侧",
			Distance: 260, Rating: 4, Tags: []string{"有纸", "高峰排队", "有洗手液"},
			Text:      "饭点人很多，但翻台快。建议错峰，或者往连廊另一头走。地面偶尔有水，穿拖鞋来要小心。",
			CreatedAt: now.Add(-8 * 24 * time.Hour).Format(time.RFC3339), Likes: 3,
		},
		{
			ID: "r6", UserID: demoID, UserName: demo.Nickname, UserAvatar: demo.AvatarID,
			ToiletID: "t-street", ToiletName: "商业街 2F 公共卫生间", Area: "三号门附近 · 商业街二层",
			Distance: 380, Rating: 4, Tags: []string{"坑位多", "母婴室", "夜间开放"},
			Text:      "二楼尽头，坑位是真的多，适合晚课后紧急集合。母婴室有独立门，细节好评。",
			CreatedAt: now.Add(-9 * 24 * time.Hour).Format(time.RFC3339), Likes: 4,
		},
		{
			ID: "r7", UserID: demoID, UserName: demo.Nickname, UserAvatar: demo.AvatarID,
			ToiletID: "t-stadium", ToiletName: "白帆体育场 西看台公厕", Area: "二号门附近 · 西看台一层",
			Distance: 520, Rating: 4, Tags: []string{"无障碍", "运动后友好", "有纸"},
			Text:      "跑完 800 米之后发现这里还有纸，感动。更衣区旁边有洗手池，晚上灯也亮。",
			CreatedAt: now.Add(-11 * 24 * time.Hour).Format(time.RFC3339), Likes: 2,
		},
		{
			ID: "r8", UserID: demoID, UserName: demo.Nickname, UserAvatar: demo.AvatarID,
			ToiletID: "t-pool", ToiletName: "游泳馆 1F 更衣区卫生间", Area: "三号门 · 游泳馆一层",
			Distance: 640, Rating: 5, Tags: []string{"需刷卡", "淋浴", "无障碍"},
			Text:      "游完泳冲个澡再上厕所，体验直接拉满。需要校园卡，外馆人员记得走一层大厅。",
			CreatedAt: now.Add(-14 * 24 * time.Hour).Format(time.RFC3339), Likes: 4,
		},
	}

	posts := []*model.Post{
		{
			ID: "p1", UserID: "u_anon1", UserName: "匿名厕友", UserBadge: "奶蛙守护者",
			AvatarEmoji: "🐸", AvatarBg: "#ffe08c",
			Text:  "今天在图书馆二楼发现一个带窗的坑位。阳光洒下来那一刻，我原谅了早八，也原谅了昨天在群里问我借纸的人。#厕所文学 #风水宝地",
			Image: "assets/images/frog-paint.webp", ImgPosition: "center 30%", Caption: "实拍：坑位窗外的风景（并没有）",
			Likes: 88, Comments: 12, CreatedAt: now.Add(-3 * time.Minute).Format(time.RFC3339),
		},
		{
			ID: "p2", UserID: "u_anon2", UserName: "蹲到腿麻", UserBadge: "喷射战士",
			AvatarEmoji: "😵", AvatarBg: "#ffd0c2",
			Text:  "求问：为什么每个厕所的最后一个坑位都像盲盒？你永远不知道推开门，迎接你的是干净、是水渍，还是一位正在思考人生的学长。",
			Likes: 43, Comments: 21, CreatedAt: now.Add(-18 * time.Minute).Format(time.RFC3339),
		},
		{
			ID: "p3", UserID: "u_anon3", UserName: "纸不够用", UserBadge: "初来乍到",
			AvatarEmoji: "🧻", AvatarBg: "#dcebcb",
			Text:  "急！主教学楼 1F，谁有纸，在线等，挺急的。奶蛙说让我发个圈，说这里好人多。我现在把尊严和定位都发出来了。#憋不住文学",
			Image: "assets/images/frog-crawl-card.webp", ImgPosition: "center 38%", Caption: "现场画面：本人",
			Likes: 167, Comments: 44, CreatedAt: now.Add(-32 * time.Minute).Format(time.RFC3339),
		},
		{
			ID: "p4", UserID: "u_anon1", UserName: "匿名厕友", UserBadge: "奶蛙守护者",
			AvatarEmoji: "🐸", AvatarBg: "#ffe08c",
			Text:  "润溪湖边的公共卫生间，风景 10 分，纸量 0 分。建议改名叫「观景台」，至少 expectations 会低一点。#无纸警告",
			Image: "assets/images/frog-raft.webp", ImgPosition: "center 42%", Caption: "润溪湖的奶蛙们正在开会",
			Likes: 61, Comments: 9, CreatedAt: now.Add(-2 * time.Hour).Format(time.RFC3339),
		},
		{
			ID: "p5", UserID: "u_anon4", UserName: "南门守厕人", UserBadge: "雷霆厕王",
			AvatarEmoji: "🛡️", AvatarBg: "#d7e7ef",
			Text:  "今日情报：主教学楼 1F 东侧第二间已经补纸，第三间门锁还在修。别问我为什么知道，我在门口守了十分钟。#厕友互助",
			Image: "assets/images/frog-umbrella.webp", ImgPosition: "center 45%", Caption: "雨天的前湖，也要体面上厕所",
			Likes: 57, Comments: 8, CreatedAt: now.Add(-4 * time.Hour).Format(time.RFC3339),
		},
		{
			ID: "p6", UserID: "u_anon5", UserName: "香樟树下", UserBadge: "喷射战士",
			AvatarEmoji: "🌳", AvatarBg: "#dcebcb",
			Text:  "图书馆二楼靠窗坑位，能看到香樟树的顶。阳光很好，风也很好，只有纸盒是空的。人生大概就是这样：风景和纸不可兼得。",
			Likes: 39, Comments: 5, CreatedAt: now.Add(-6 * time.Hour).Format(time.RFC3339),
		},
	}

	db := &model.DB{
		Version:  2,
		Users:    map[string]*model.User{demo.ID: demo},
		Accounts: map[string]string{"shibajun": demo.ID},
		Reviews:  reviews,
		Posts:    posts,
	}
	return db, nil
}

func newUser(account, nickname, password, birthDate, college string) (*model.User, error) {
	salt, hash, err := security.HashPassword(password)
	if err != nil {
		return nil, err
	}
	id, err := security.RandomID("u_")
	if err != nil {
		return nil, err
	}
	handle, err := security.RandomID("naiwa_")
	if err != nil {
		return nil, err
	}
	now := time.Now()
	return &model.User{
		ID: id, Account: account, Nickname: nickname, Handle: handle,
		PasswordHash: hash, PasswordSalt: salt,
		Signature: "刚注册，先看看别人怎么拉。", AvatarID: "milk-poop",
		BirthDate: birthDate, College: college, Campus: "前湖校区 · 北院",
		Intimacy: 100, Checkins: 0, Streak: 1,
		CreatedAt: now.Format(time.RFC3339), LastLoginAt: now.Format(time.RFC3339),
		TaskDate:       now.Format("2006-01-02"),
		Tasks:          model.TaskState{Claimed: []string{}},
		RewardsClaimed: []int{},
		LikedReviews:   map[string]bool{},
		LikedPosts:     map[string]bool{},
		ToiletBonds:    map[string]*model.ToiletBond{},
		Favorites:      []string{},
		Pet: model.Pet{
			Name: "壳壳", Exp: 0, Hunger: 80, Mood: 80, Clean: 80,
		},
		PetPoints:      0,
		PetInventory:   model.PetInventory{},
		PetEarnDate:    now.Format("2006-01-02"),
		PetDailyEarned: 0,
	}, nil
}

func newGuest() (*model.User, error) {
	user, err := newUser("", "游客奶蛙", "", "", "")
	if err != nil {
		return nil, err
	}
	user.Account = fmt.Sprintf("guest_%s", user.ID[len(user.ID)-5:])
	user.IsGuest = true
	user.PasswordHash = ""
	user.PasswordSalt = ""
	user.Intimacy = 300
	user.Streak = 1
	user.Pet.Exp = 160
	user.PetPoints = 3
	user.PetInventory = model.PetInventory{Snack: 1, Toy: 1, Bubble: 1}
	return user, nil
}
