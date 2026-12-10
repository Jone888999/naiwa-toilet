// Static visual definitions migrated from the legacy data.js. Business data
// (users, XP, bonds, coins, posts) always comes from the Go API instead.

export const APP = {
  name: "奶蛙寻厕",
  english: "NAIWA TOILET FINDER",
  version: "v2.0.0",
  campus: "南昌大学 · 前湖校区",
  invitationCode: "NAIWA-NCU-888",
} as const;

export interface LevelDef {
  level: number;
  title: string;
  threshold: number;
  icon: string;
  desc: string;
  perk: string;
}

export const LEVELS: LevelDef[] = [
  { level: 1, title: "初来乍到", threshold: 0, icon: "🌱", desc: "刚刚注册，导航还停在“家”，最近的厕所靠缘分。", perk: "解锁「奶屎·幼体」" },
  { level: 2, title: "寻寻觅觅", threshold: 120, icon: "🧭", desc: "开始认真研究每一栋楼的厕所分布，路过洗手间会多看一眼。", perk: "解锁「摊手奶蛙」" },
  { level: 3, title: "茅塞顿开", threshold: 280, icon: "💡", desc: "第一次成功打卡，世界观被冲开，开始给坑位写小作文。", perk: "解锁「沉思鼠蛙」" },
  { level: 4, title: "飞沙走石", threshold: 520, icon: "🌀", desc: "打卡成瘾，走路都带风。厕所门一开，你就知道纸还剩多少。", perk: "解锁「比耶奶蛙」" },
  { level: 5, title: "喷射战士", threshold: 800, icon: "🚀", desc: "关键时刻总能找到坑位，评价区常驻，被厕友称为“人形导航”。", perk: "解锁「雷霆奶屎王」" },
  { level: 6, title: "雷霆厕王", threshold: 1200, icon: "⚡", desc: "厕所大粉，一呼百应。你的一句“这里没纸”，能让半栋楼沉默。", perk: "解锁「天使奶蛙」「害羞奶蛙」" },
  { level: 7, title: "奶蛙守护者", threshold: 1800, icon: "👑", desc: "最高荣誉。头像框变成金色，厕所见了你都自动冲水。", perk: "解锁「奶屎圣体」「油画奶蛙」与金色头像框" },
];

export interface AvatarDef {
  id: string;
  name: string;
  level: number;
  rarity: string;
  img: string;
  cutout: boolean;
  quote: string;
  bg: string;
}

export const AVATARS: AvatarDef[] = [
  { id: "milk-poop", name: "奶屎·幼体", level: 1, rarity: "N", img: "assets/images/milk-poop.webp", cutout: true, quote: "初来乍到，先占个坑。", bg: "#ffe9a3" },
  { id: "frog-wave", name: "摊手奶蛙", level: 2, rarity: "R", img: "assets/images/mascot-wave.webp", cutout: true, quote: "不是我不想努力，是厕所太远。", bg: "#dfeacb" },
  { id: "frog-think", name: "沉思鼠蛙", level: 3, rarity: "SR", img: "assets/images/mascot-think.webp", cutout: true, quote: "我在思考，下一个厕所去哪上。", bg: "#ffe1d5" },
  { id: "frog-peace", name: "比耶奶蛙", level: 4, rarity: "SR", img: "assets/images/mascot-peace.webp", cutout: true, quote: "只要姿势够抽象，哪里都是主场。", bg: "#ffe08c" },
  { id: "milk-poop-king", name: "雷霆奶屎王", level: 5, rarity: "SSR", img: "assets/images/milk-poop-king.webp", cutout: true, quote: "雷霆一怒，坑位让步。", bg: "#ffd0bf" },
  { id: "frog-angel", name: "天使奶蛙", level: 6, rarity: "SSR", img: "assets/images/frog-angel-card.webp", cutout: false, quote: "神降临了，准备好拉屎了吗？", bg: "#d7e7ef" },
  { id: "frog-shy", name: "害羞奶蛙", level: 6, rarity: "SSR", img: "assets/images/mascot-shy.webp", cutout: true, quote: "别看我，我只是来借纸的。", bg: "#ffe4d2" },
  { id: "milk-poop-saint", name: "奶屎圣体", level: 7, rarity: "UR", img: "assets/images/milk-poop-saint.webp", cutout: true, quote: "愿每一个憋着的人，都能遇见圣光与纸。", bg: "#fff0b8" },
  { id: "frog-paint", name: "油画奶蛙", level: 7, rarity: "LEGEND", img: "assets/images/frog-paint.webp", cutout: false, quote: "我在思考，下一个厕所去哪上。（古典版）", bg: "#d8c19a" },
];

export interface ZodiacDef {
  id: string;
  name: string;
  chen: string;
  image: string;
  trait: string;
}

export const ZODIACS: ZodiacDef[] = [
  { id: "rat", name: "鼠", chen: "子鼠", image: "assets/zodiac/rat.webp", trait: "机灵、会囤纸、总能在最后一格找到空位。" },
  { id: "ox", name: "牛", chen: "丑牛", image: "assets/zodiac/ox.webp", trait: "稳、能憋、不轻易认输。" },
  { id: "tiger", name: "虎", chen: "寅虎", image: "assets/zodiac/tiger.webp", trait: "行动力强，看到厕所指示灯亮起就会冲。" },
  { id: "rabbit", name: "兔", chen: "卯兔", image: "assets/zodiac/rabbit.webp", trait: "耳朵灵，能听见哪个隔间刚空出来。" },
  { id: "dragon", name: "龙", chen: "辰龙", image: "assets/zodiac/dragon.webp", trait: "自带气场，连找厕所都像御驾亲征。" },
  { id: "snake", name: "蛇", chen: "巳蛇", image: "assets/zodiac/snake.webp", trait: "安静、敏锐，擅长发现隐藏隔间。" },
  { id: "horse", name: "马", chen: "午马", image: "assets/zodiac/horse.webp", trait: "跑得快，能从教学楼一路冲刺到食堂。" },
  { id: "goat", name: "羊", chen: "未羊", image: "assets/zodiac/goat.webp", trait: "温和、爱干净，是厕所文明大使。" },
  { id: "monkey", name: "猴", chen: "申猴", image: "assets/zodiac/monkey.webp", trait: "灵活、爱整活，能在门板上写厕所文学。" },
  { id: "rooster", name: "鸡", chen: "酉鸡", image: "assets/zodiac/rooster.webp", trait: "准时、自律，连上厕所都有固定时间表。" },
  { id: "dog", name: "狗", chen: "戌狗", image: "assets/zodiac/dog.webp", trait: "忠诚、热心，是借纸第一响应人。" },
  { id: "pig", name: "猪", chen: "亥猪", image: "assets/zodiac/pig.webp", trait: "松弛、有福气，能把坑位坐出家的感觉。" },
];

export interface PetStageDef {
  stage: number;
  name: string;
  subtitle: string;
  threshold: number;
  next: number;
  image: string;
  desc: string;
}

export const PET_STAGES: PetStageDef[] = [
  { stage: 1, name: "蛋期", subtitle: "一颗还在做梦的奶屎蛋", threshold: 0, next: 80, image: "assets/pet/stage-1.svg", desc: "壳壳还在蛋里打呼噜。" },
  { stage: 2, name: "幼虫期", subtitle: "白白胖胖的干饭蛴螬", threshold: 80, next: 220, image: "assets/pet/stage-2.svg", desc: "学会推球，但经常撞墙。" },
  { stage: 3, name: "蛹期", subtitle: "金壳包裹的睡美人", threshold: 220, next: 480, image: "assets/pet/stage-3.svg", desc: "正在重组身体，顺便思考虫生。" },
  { stage: 4, name: "成虫期", subtitle: "戴红围巾的推粪小队长", threshold: 480, next: 900, image: "assets/pet/stage-4.svg", desc: "正式上岗，负责推走今天的坏心情。" },
  { stage: 5, name: "王期", subtitle: "雷霆壳王·本校区推粪冠军", threshold: 900, next: 0, image: "assets/pet/stage-5.svg", desc: "加冕成功，所有坑位为它让路。" },
];

export interface CareActionDef {
  id: string;
  item: "snack" | "toy" | "bubble";
  icon: string;
  label: string;
  desc: string;
  color: string;
}

export const CARE_ACTIONS: CareActionDef[] = [
  { id: "feed", item: "snack", icon: "🍡", label: "投喂奶屎球", desc: "+8 成长 · 饥饿 +15", color: "#ffe08c" },
  { id: "play", item: "toy", icon: "🎾", label: "陪它推球", desc: "+6 成长 · 心情 +15", color: "#dcebcb" },
  { id: "clean", item: "bubble", icon: "🫧", label: "擦亮外壳", desc: "+5 成长 · 清洁 +25", color: "#d7e7ef" },
];

export interface PetItemDef {
  id: string;
  action: string;
  name: string;
  icon: string;
  desc: string;
  cost: number;
}

export const PET_ITEMS: PetItemDef[] = [
  { id: "snack", action: "feed", name: "奶屎球", icon: "🍡", desc: "投喂用。香喷喷，壳壳最爱。", cost: 1 },
  { id: "toy", action: "play", name: "逗虫棒", icon: "🎾", desc: "陪玩用。推球十分钟，快乐一整天。", cost: 1 },
  { id: "bubble", action: "clean", name: "泡泡刷", icon: "🫧", desc: "清洁用。把壳擦到能照镜子。", cost: 1 },
];

export interface BondLevelDef {
  level: number;
  title: string;
  threshold: number;
}

export const BOND_LEVELS: BondLevelDef[] = [
  { level: 1, title: "点头之交", threshold: 0 },
  { level: 2, title: "眼熟厕友", threshold: 20 },
  { level: 3, title: "熟客", threshold: 60 },
  { level: 4, title: "老坑友", threshold: 120 },
  { level: 5, title: "本命坑", threshold: 200 },
];

export type ThemeId = "butter" | "campus" | "camphor";

export interface ThemeDef {
  id: ThemeId;
  name: string;
  note: string;
  swatch: string;
}

export const THEMES: ThemeDef[] = [
  { id: "butter", name: "奶蛙黄", note: "原始主题", swatch: "#ffd33d" },
  { id: "campus", name: "前湖蓝", note: "南大家园感", swatch: "#8dc8ee" },
  { id: "camphor", name: "香樟绿", note: "前湖的树", swatch: "#9fc48b" },
];

export interface FakeLocation {
  id: string;
  label: string;
  short: string;
  x: number;
  y: number;
}

export const FAKE_LOCATIONS: FakeLocation[] = [
  { id: "main", label: "南昌大学前湖校区 · 主教学楼东侧", short: "主教学楼东侧", x: 42, y: 50 },
  { id: "library", label: "南昌大学前湖校区 · 图书馆南门", short: "图书馆南门", x: 56, y: 38 },
  { id: "gate3", label: "南昌大学前湖校区 · 三号门商业街", short: "三号门商业街", x: 68, y: 47 },
];

export interface FriendRank {
  name: string;
  emoji: string;
  points: number;
  badge: string;
  trend: string;
}

export const FRIEND_RANKING: FriendRank[] = [
  { name: "雷霆厕王", emoji: "⚡", points: 1680, badge: "Lv.7 奶蛙守护者", trend: "+3" },
  { name: "蹲到腿麻", emoji: "😵", points: 1320, badge: "Lv.6 雷霆厕王", trend: "+1" },
  { name: "纸不够用", emoji: "🧻", points: 980, badge: "Lv.5 喷射战士", trend: "+2" },
  { name: "南门守厕人", emoji: "🛡️", points: 760, badge: "Lv.4 飞沙走石", trend: "—" },
  { name: "香樟树下", emoji: "🌳", points: 620, badge: "Lv.4 飞沙走石", trend: "+1" },
];

export interface VirtualComment {
  user: string;
  emoji: string;
  bg: string;
  text: string;
}

export const VIRTUAL_COMMENTS: VirtualComment[] = [
  { user: "奶蛙", emoji: "🐸", bg: "#dcebcb", text: "已阅。建议带纸。这条评论来自一只不会打字的蛙。" },
  { user: "蹲到腿麻", emoji: "😵", bg: "#ffd0c2", text: "兄弟，定位发一下，我有纸。" },
  { user: "纸不够用", emoji: "🧻", bg: "#ffe08c", text: "已转发到「前湖借纸互助群」，挺住。" },
  { user: "南门守厕人", emoji: "🛡️", bg: "#d7e7ef", text: "这条信息已加入今日坑位情报，感谢匿名厕友。" },
];

export interface UrgencyLevel {
  max: number;
  label: string;
  note: string;
  emoji: string;
}

export const MOOD = {
  urgencyLevels: [
    { max: 20, label: "岁月静好", note: "可以挑一个带窗的坑", emoji: "🌿" },
    { max: 45, label: "略有感觉", note: "建议顺路解决", emoji: "🙂" },
    { max: 70, label: "开始着急", note: "别坐电梯了，走楼梯", emoji: "😬" },
    { max: 90, label: "非常紧急", note: "奶蛙已开启最短路径", emoji: "🏃" },
    { max: 100, label: "十万火急", note: "不要相信任何“马上到”", emoji: "🚨" },
  ] as UrgencyLevel[],
  homeTips: [
    "下课高峰 10:00 / 15:40，主教学楼东侧第二间通常更空。",
    "图书馆二层靠窗的坑位能看到香樟树，但纸量看运气。",
    "饭点去三食堂不如穿过连廊，二食堂后门翻台更快。",
    "润溪湖风景最好，但没有纸。晚上路灯偏暗，建议结伴。",
  ],
  litter: [
    "本产品不含真实厕所，但包含真实便意。",
    "有纸时不要声张，没纸时立刻广播。",
    "厕所可以抽象，坐标必须真实。",
    "你推开的每一扇隔间门，都是命运盲盒。",
  ],
};

export const SERVICES_NOTE = "课表、成绩、场馆预约等入口由南大家园提供，本项目只做寻厕场景的快捷跳转演示。";

export const CHECKIN_TAGS = ["有纸", "干净", "坑位多", "无障碍", "风水宝地", "适合摸鱼", "信号满格", "无纸警告"];

export const MAP_FILTERS = ["全部", "有纸", "无障碍", "24h", "坑位多", "母婴室", "夜间开放"];

export const REVIEW_FILTERS = ["全部", "有纸", "干净", "风水宝地", "适合摸鱼"];

export const POOP_LABELS = ["", "1.0 · 灾难现场", "2.0 · 勉强能蹲", "3.0 · 普通水平", "4.0 · 体验不错", "5.0 · 天堂级体验"];
