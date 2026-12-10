export interface Stats {
  checkins: number;
  likes: number;
  reviews: number;
}

export interface UserView {
  id: string;
  name: string;
  handle: string;
  account: string;
  signature: string;
  avatarId: string;
  birthday?: string;
  college?: string;
  campus: string;
  joined: string;
  intimacy: number;
  streak: number;
  isGuest: boolean;
  favorites: string[];
  stats: Stats;
}

export interface GameLevel {
  level: number;
  title: string;
  threshold: number;
  icon: string;
  desc: string;
  perk: string;
}

export interface LevelView extends GameLevel {
  next?: GameLevel | null;
  progress: number;
  remaining: number;
}

export interface Zodiac {
  id: string;
  name: string;
  chen: string;
  element: string;
  trait: string;
  lucky: string;
  image: string;
  birth?: string;
  nextHint: string;
}

export interface ReviewView {
  id: string;
  toilet: string;
  toiletId: string;
  area: string;
  distance: string;
  rating: number;
  tags: string[];
  text: string;
  date: string;
  img?: string;
  imgPosition?: string;
  caption?: string;
  likes: number;
  liked: boolean;
}

export interface PostView {
  id: string;
  user: string;
  badge: string;
  avatarEmoji: string;
  avatarBg: string;
  time: string;
  text: string;
  img?: string;
  imgPosition?: string;
  imgCaption?: string;
  likes: number;
  comments: number;
  liked: boolean;
}

export interface PetStage {
  stage: number;
  name: string;
  subtitle: string;
  threshold: number;
  next?: number;
  image: string;
  desc: string;
}

export interface PetInventory {
  snack: number;
  toy: number;
  bubble: number;
}

export interface PetView {
  name: string;
  exp: number;
  stage: PetStage;
  stageProgress: number;
  hunger: number;
  mood: number;
  clean: number;
  points: number;
  dailyEarned: number;
  inventory: PetInventory;
}

export interface ToiletBondView {
  toiletId: string;
  name: string;
  landmark: string;
  intimacy: number;
  level: number;
  title: string;
  nextThreshold?: number;
  progress: number;
  checkins: number;
  streak: number;
  lastCheckin?: string;
  todayChecked: boolean;
}

export interface TaskDef {
  id: string;
  icon: string;
  title: string;
  desc: string;
  reward: number;
  target: number;
  action: string;
  unit: string;
}

export interface TaskProgress extends TaskDef {
  progress: number;
  claimed: boolean;
  canClaim: boolean;
}

export interface Badge {
  id: string;
  name: string;
  icon: string;
  bg: string;
  desc: string;
  hint: string;
  unlocked: boolean;
  progress: number;
  target: number;
}

export interface Reward {
  id: number;
  icon: string;
  title: string;
  desc: string;
  requiredLevel: number;
  claimed: boolean;
  ready: boolean;
}

export interface PetItem {
  id: string;
  action: string;
  name: string;
  icon: string;
  desc: string;
  cost: number;
}

export interface Toilet {
  id: string;
  name: string;
  landmark: string;
  area: string;
  building: string;
  floor: string;
  distance: number;
  rating: number;
  reviewCount: number;
  stalls: number;
  hasPaper: boolean;
  accessible: boolean;
  open24h: boolean;
  babyRoom: boolean;
  openHours: string;
  tags: string[];
  notes: string;
  image?: string;
  photos?: string[];
  floorPlan?: string;
  accessibleType?: string;
  x: number;
  y: number;
  report?: string;
  updatedAt?: string;
}

export interface CampusView {
  name: string;
  short: string;
  address: string;
  academic: string;
  note: string;
}

export interface Notice {
  icon: string;
  title: string;
  text: string;
  time: string;
}

export interface CampusService {
  icon: string;
  title: string;
  desc: string;
  tone: string;
  badge?: string;
}

export interface MetaView {
  version: string;
  serverNow: string;
  year: number;
}

export interface Profile {
  user: UserView;
  level: LevelView;
  zodiac?: Zodiac | null;
  reviews: ReviewView[];
  tasks: TaskProgress[];
  badges: Badge[];
  rewards: Reward[];
  pet: PetView;
  toiletBonds: ToiletBondView[];
  petItems: PetItem[];
  toilets: Toilet[];
  posts: PostView[];
  notices: Notice[];
  services: CampusService[];
  campus: CampusView;
  closestToilet: Toilet;
  meta: MetaView;
}

export interface Action {
  profile?: Profile;
  levelUp?: GameLevel;
  gained?: number;
  message?: string;
}

export interface SessionResponse {
  authenticated: boolean;
  profile?: Profile;
}

export interface MeResponse {
  profile: Profile;
  serverTime: string;
}

export interface ToiletsResponse {
  toilets: Toilet[];
  disclaimer: string;
}

export interface ZodiacsResponse {
  zodiacs: Zodiac[];
}

export interface RegisterInput {
  account: string;
  nickname: string;
  password: string;
  birthday: string;
  college: string;
}

export interface CheckinInput {
  toiletId: string;
  rating: number;
  tags: string[];
  text: string;
}
