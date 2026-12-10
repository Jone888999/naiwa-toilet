package campus

import "naiwa/internal/model"

const (
	Name     = "南昌大学 · 前湖校区"
	Short    = "前湖校区"
	Address  = "江西省南昌市红谷滩区学府大道 999 号"
	Academic = "北院 · 修贤/慧源社区"
	Note     = "校园设施数据为比赛演示采集，真实位置与开放时间请以学校现场及南大家园为准。"
)

var Toilets = []model.Toilet{
	{
		ID: "t-main", Name: "主教学楼 1F 东侧公厕", Landmark: "主教学楼", Area: "智慧之眼 · 一层东侧走廊",
		Building: "主教学楼", Floor: "1F", Distance: 90, Rating: 4.8, ReviewCount: 46, Stalls: 14,
		HasPaper: true, Accessible: true, Open24h: false, BabyRoom: false, OpenHours: "06:30–22:30",
		Tags: []string{"有纸", "坑位多", "近", "有洗手液"}, Notes: "下课高峰 10:00 / 15:40 会排队，往东侧走廊尽头走第二间更空。",
		X: 42, Y: 42, Report: "3 分钟前有厕友补纸", UpdatedAt: "刚刚",
	},
	{
		ID: "t-library", Name: "图书馆 2F 西侧卫生间", Landmark: "图书馆", Area: "正气广场旁 · 二层西侧",
		Building: "图书馆", Floor: "2F", Distance: 210, Rating: 4.6, ReviewCount: 31, Stalls: 8,
		HasPaper: true, Accessible: true, Open24h: false, BabyRoom: false, OpenHours: "07:30–22:30",
		Tags: []string{"有纸", "安静", "无障碍", "镜子亮"}, Notes: "靠窗位置能看到香樟树。考试周建议避开 12:00–13:30。",
		X: 58, Y: 26, Report: "12 分钟前有人上报：隔间门锁修复", UpdatedAt: "12 分钟前",
	},
	{
		ID: "t-canteen3", Name: "第三食堂 1F 北侧公厕", Landmark: "第三食堂", Area: "前湖北院 · 食堂一层北侧",
		Building: "第三食堂", Floor: "1F", Distance: 260, Rating: 4.3, ReviewCount: 67, Stalls: 12,
		HasPaper: true, Accessible: false, Open24h: false, BabyRoom: false, OpenHours: "06:30–20:30",
		Tags: []string{"有纸", "洗手液", "高峰排队", "近食堂"}, Notes: "饭点排队明显，可以穿过连廊去二食堂后门。地面偶尔有水，小心滑。",
		X: 30, Y: 58, Report: "饭点排队约 4 分钟", UpdatedAt: "18 分钟前",
	},
	{
		ID: "t-stadium", Name: "白帆体育场 西看台公厕", Landmark: "白帆体育场", Area: "二号门附近 · 西看台一层",
		Building: "白帆体育场", Floor: "1F", Distance: 520, Rating: 4.4, ReviewCount: 24, Stalls: 10,
		HasPaper: true, Accessible: true, Open24h: false, BabyRoom: false, OpenHours: "06:00–22:00",
		Tags: []string{"有纸", "无障碍", "运动后友好"}, Notes: "夜跑期间灯光充足。大型活动时会临时调整开放区域。",
		X: 74, Y: 64, Report: "夜跑时段纸量充足", UpdatedAt: "35 分钟前",
	},
	{
		ID: "t-street", Name: "商业街 2F 公共卫生间", Landmark: "商业街", Area: "三号门附近 · 商业街二层",
		Building: "商业街", Floor: "2F", Distance: 380, Rating: 4.0, ReviewCount: 52, Stalls: 16,
		HasPaper: true, Accessible: false, Open24h: false, BabyRoom: true, OpenHours: "10:00–23:00",
		Tags: []string{"有纸", "坑位多", "夜间开放", "母婴室"}, Notes: "二楼尽头。晚高峰油烟味比较重，但坑位多、翻台快。",
		X: 65, Y: 55, Report: "今晚 22:30 前可用", UpdatedAt: "1 小时前",
	},
	{
		ID: "t-pool", Name: "游泳馆 1F 更衣区卫生间", Landmark: "游泳馆", Area: "三号门 · 游泳馆一层",
		Building: "游泳馆", Floor: "1F", Distance: 640, Rating: 4.7, ReviewCount: 18, Stalls: 8,
		HasPaper: true, Accessible: true, Open24h: false, BabyRoom: false, OpenHours: "09:00–21:30",
		Tags: []string{"有纸", "淋浴", "需刷卡", "无障碍"}, Notes: "需要校园卡进入更衣区；外馆人员请走一层大厅公共卫生间。",
		X: 78, Y: 45, Report: "需刷卡进入", UpdatedAt: "2 小时前",
	},
	{
		ID: "t-hospital", Name: "校医院 1F 无障碍卫生间", Landmark: "校医院", Area: "环游车校医院站旁 · 一层",
		Building: "校医院", Floor: "1F", Distance: 470, Rating: 4.9, ReviewCount: 11, Stalls: 4,
		HasPaper: true, Accessible: true, Open24h: true, BabyRoom: false, OpenHours: "24 小时",
		Tags: []string{"无障碍", "24h", "干净", "有洗手液"}, Notes: "夜间急诊通道可进入。空间宽敞，扶手和紧急呼叫按钮可用。",
		X: 22, Y: 70, Report: "24 小时开放 · 夜间有灯", UpdatedAt: "今天",
	},
	{
		ID: "t-tianjian", Name: "天健园九食堂 2F 公厕", Landmark: "天健园九食堂", Area: "天健社区 · 九食堂二层",
		Building: "天健园九食堂", Floor: "2F", Distance: 720, Rating: 4.2, ReviewCount: 38, Stalls: 18,
		HasPaper: true, Accessible: true, Open24h: false, BabyRoom: false, OpenHours: "06:30–21:00",
		Tags: []string{"有纸", "坑位多", "无障碍", "高峰排队"}, Notes: "环游车可直达。二层比一层空，靠西侧那一排信号更好。",
		X: 76, Y: 78, Report: "当前排队 2 人", UpdatedAt: "6 分钟前",
	},
	{
		ID: "t-lake", Name: "润溪湖 · 植物园公共卫生间", Landmark: "润溪湖", Area: "润溪湖东岸 · 植物园入口",
		Building: "植物园", Floor: "1F", Distance: 840, Rating: 3.9, ReviewCount: 9, Stalls: 6,
		HasPaper: false, Accessible: false, Open24h: false, BabyRoom: false, OpenHours: "06:00–21:00",
		Tags: []string{"风景好", "无纸", "夜间照明", "散步路线"}, Notes: "风景最好的一个坑位，但没有纸。晚上路灯偏暗，建议结伴。",
		X: 47, Y: 84, Report: "纸盒空 · 建议自带", UpdatedAt: "昨天",
	},
}

type Service struct {
	Icon  string `json:"icon"`
	Title string `json:"title"`
	Desc  string `json:"desc"`
	Tone  string `json:"tone"`
	Badge string `json:"badge,omitempty"`
}

var Services = []Service{
	{"🗓️", "课表", "今天 3 节课 · 下一节 主教 302", "yellow", "南大家园"},
	{"🏟️", "场馆预约", "白帆体育场 · 18:00 后可约", "mint", "可预约"},
	{"💳", "校园卡", "余额 ¥42.60 · 正常", "peach", ""},
	{"🏥", "校医院", "24h 急诊 · 距你 470m", "blue", "24h"},
	{"🔎", "失物招领", "今日新增 6 条 · 有 1 把伞", "cream", ""},
	{"🛠️", "设施报修", "没纸 / 门锁 / 水龙头", "cream", ""},
}

type Notice struct {
	Icon  string `json:"icon"`
	Title string `json:"title"`
	Text  string `json:"text"`
	Time  string `json:"time"`
}

var Notices = []Notice{
	{"🧻", "你关注的主教学楼 1F 补纸了", "刚刚有厕友上报：纸盒已补满，洗手液也换了新的。", "3 分钟前"},
	{"⚡", "雷霆厕王向你发来好友申请", "对方留言：听说你也是飞沙走石段位，交流一下？", "1 小时前"},
	{"🎁", "本周亲密度奖励待领取", "连续打卡 7 天，可领取「金色厕纸」头像挂件。", "昨天"},
}
