export type ChatCategory = 'all' | 'friends' | 'unread' | 'groups' | 'work' | 'favorites';

export type UserStatus = 'online' | 'busy' | 'offline';

export type EmotionalMode = 'neutral' | 'romantico' | 'divertido' | 'misterioso' | 'relajante' | 'futurista';

export interface DigitalAvatarConfig {
  skinTone: string;
  hairStyle: 'short' | 'long' | 'curly' | 'bob' | 'spiky' | 'bun' | 'mohawk' | 'none';
  hairColor: string;
  eyeColor: string;
  outfit: 'hoodie' | 'suit' | 'cyber' | 'casual' | 'astronaut';
  outfitColor: string;
  accessory: 'none' | 'glasses' | 'sunglasses' | 'headphones' | 'crown' | 'halo';
  auraColor: string;
  expression: 'happy' | 'love' | 'surprised' | 'cool' | 'wink';
  photoSnapshotUrl?: string;
}

export interface CustomStickerPack {
  id: string;
  name: string;
  stickers: StickerItem[];
}

export interface ChatPersonalityTheme {
  id: string;
  name: string;
  headerGradient: string;
  bubbleMeBg: string;
  bubbleMeText: string;
  bubbleThemBg: string;
  bubbleThemText: string;
  accentColor: string;
  sendEffect?: 'none' | 'confetti' | 'hearts' | 'sparks' | 'bubbles';
  soundPack?: 'default' | 'cyber' | 'soft' | 'retro' | 'mute';
  animatedBg?: 'none' | 'aurora' | 'stars' | 'particles';
}

export interface TimeCapsuleAttachment {
  type: 'image' | 'video' | 'voice';
  url: string;
  name?: string;
  duration?: string;
}

export interface TimeCapsuleData {
  id: string;
  unlockTime: number;
  occasion: string;
  isSurprise?: boolean;
  unlocked?: boolean;
  attachments?: TimeCapsuleAttachment[];
}

export interface UserProfile {
  id: string;
  name: string;
  username: string;
  avatarUrl: string;
  bio: string;
  phone: string;
  email: string;
  accountCreated?: boolean;
  status: UserStatus;
  wallpaperId: string;
  customWallpaperUrl?: string;
  wallpaperDim?: number; // 0 to 1, default 0.4 for clear visibility
  doNotDisturb: boolean; // Modo No Molestar
  dndDuration?: string; // '1h' | '8h' | 'always' | 'custom'
  nightMode?: boolean; // Modo nocturno (tonos oscuros vs colores claros azules)
  monthlyTheme?: string; // Tema mensual festivo ('auto' o id del tema)
  colorBlindnessMode?: 'normal' | 'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia';
  aiModeEnabled: boolean;
  autoReplyWithAi?: boolean;
  autoCorrectEnabled?: boolean;
  parentalControlEnabled?: boolean;
  parentName?: string;
  parentPhone?: string;
  voiceSubtitlesEnabled?: boolean;
  sharedCanvasEnabled?: boolean;
  sharedCalendarEnabled?: boolean;
  virtualPetEnabled?: boolean;
  language?: 'es' | 'en' | 'pt' | 'fr';
  weatherEffect?: 'none' | 'rain' | 'snow' | 'stars';
  deviceMode?: 'auto' | 'mobile' | 'desktop' | 'tablet'; // Dispositivo: celular (móvil sin desorden), computadora, tablet, o automático
  vibrateOnCall?: boolean;
  vibrateOnMessage?: boolean;
  wakeScreenOnCall?: boolean;
  wakeScreenOnMessage?: boolean;
  callRingtoneId?: string; // 'pidgex_melody' | 'tropical_bird' | 'digital_phone' | 'retro_synth' | 'marimba_pop' | 'custom'
  customCallRingtoneUrl?: string;
  customCallRingtoneName?: string;
  messageToneId?: string; // 'pidgex_chirp' | 'soft_chime' | 'bubble_pop' | 'digital_pulse' | 'happy_whistle' | 'custom'
  customMessageToneUrl?: string;
  customMessageToneName?: string;
  digitalAvatar?: DigitalAvatarConfig;
  customStickers?: StickerItem[];
  customStickerPacks?: CustomStickerPack[];
  achievements?: string[];
  gamePoints?: number;
  isVerified?: boolean;
  stealthGhostMode?: boolean;
  pendingFriendRequests?: {
    id: string;
    name: string;
    username?: string;
    phone?: string;
    avatarUrl: string;
    initialMessage?: string;
    category?: any;
    timestamp: string;
  }[];
}

export interface GlobalAnnouncement {
  id: string;
  text: string;
  level: 'info' | 'alert' | 'celebration';
  authorName: string;
  createdAt: number;
}

export interface MaintenanceState {
  enabled: boolean;
  message: string;
  updatedAt: number;
}

export type MessageType =
  | 'text'
  | 'image'
  | 'sticker'
  | 'gif'
  | 'voice'
  | 'video'
  | 'poll'
  | 'private'
  | 'location'
  | 'avatar_msg'
  | 'capsule'
  | 'game_invite'
  | 'memory_reel';

export interface GifItem {
  id: string;
  title: string;
  category: string;
  url: string;
  tags?: string[];
}

export interface MessageReaction {
  emoji: string;
  count: number;
  users: string[];
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string; // 'me' or contact id
  senderPhone?: string;
  senderName: string;
  senderAvatar?: string;
  type: MessageType;
  text?: string;
  mediaUrl?: string;
  thumbnailUrl?: string;
  mediaName?: string;
  mediaSize?: string;
  mediaDuration?: string;
  filter?: 'none' | 'cyber' | 'vintage' | 'noir' | 'teal';
  stickerId?: string;
  stickerTitle?: string;
  stickerSubtitle?: string;
  stickerUrl?: string;
  stickerAudioUrl?: string;
  stickerAudioDuration?: number;
  timestamp: string;
  timestampMs?: number;
  isRead: boolean;
  reactions?: Record<string, number>;
  disappearing?: boolean;
  expiresAt?: number;
  voiceFilter?: 'normal' | 'chipmunk' | 'robot' | 'deep';
  translatedText?: string;
  pollData?: PollData;
  privateData?: PrivateMessageData;
  isStarred?: boolean;
  locationData?: { lat: number; lng: number; address: string };
  avatarPayload?: {
    config: DigitalAvatarConfig;
    expression: DigitalAvatarConfig['expression'];
    audioUrl?: string;
  };
  capsuleData?: TimeCapsuleData;
  gameData?: {
    gameType: 'trivia' | 'draw' | 'memory' | 'truth_dare' | 'group_hub';
    title: string;
    scoreSummary?: string;
    gameId?: string;
  };
  emotionTag?: EmotionalMode;
}

export interface GroupMember {
  id: string;
  name: string;
  phone?: string;
  avatarUrl: string;
  isLeader: boolean; // True si es líder/administrador del grupo
  addedBy?: string;
  joinedAt?: string;
}

export interface Chat {
  id: string;
  name: string;
  username?: string;
  phone?: string;
  isFriend?: boolean;
  isBlocked?: boolean;
  avatarUrl: string;
  isVerified?: boolean;
  isOnline?: boolean;
  statusText?: string;
  type: 'direct' | 'group';
  categories: ChatCategory[];
  unreadCount: number;
  pinned?: boolean;
  isArchived?: boolean;
  lastMessageText: string;
  lastMessageTime: string;
  lastMessageRead?: boolean;
  hasAiSuggestion?: boolean;
  customWallpaperId?: string;
  customWallpaperUrl?: string;
  isTyping?: boolean;
  isRealTime?: boolean;
  roomId?: string;
  onlineCount?: number;
  activeUsers?: { id: string; name: string; avatarUrl?: string }[];
  headerGradient?: string;
  personalityTheme?: ChatPersonalityTheme;
  emotionalMode?: EmotionalMode;
  aiAssistantEnabled?: boolean;
  messages: Message[];
  // Group Specific Properties
  creatorId?: string;
  groupMembers?: GroupMember[];
  description?: string;
  isLocked?: boolean;
  lockPin?: string;
  disappearingMessages?: boolean;
  countdownEvent?: { title: string; targetDate: string } | null;
  streakDays?: number;
  lastMessageId?: string;
  friendAddedAt?: number;
  addedByUserId?: string;
  addedByPhone?: string;
  addedByName?: string;
  activeGroupGame?: {
    gameId: string;
    gameType: 'trivia' | 'draw' | 'truth_dare';
    title: string;
    hostName: string;
    status: 'lobby' | 'active' | 'finished';
    playerCount: number;
    updatedAt: number;
  } | null;
}

export type GroupGameType = 'trivia' | 'draw' | 'truth_dare';

export interface GroupGamePlayer {
  id: string;
  name: string;
  avatarUrl: string;
  phone?: string;
  score: number;
  joinedAt: number;
}

export interface DrawStroke {
  points: { x: number; y: number }[];
  color: string;
  width: number;
}

export interface GroupGameTriviaQuestion {
  id: string;
  category: string;
  question: string;
  options: string[];
  correctIndex: number;
}

export interface GroupGameState {
  gameId: string;
  chatId: string;
  gameType: GroupGameType;
  title: string;
  status: 'lobby' | 'active' | 'finished';
  hostId: string;
  hostName: string;
  players: GroupGamePlayer[];
  round: number;
  totalRounds: number;
  updatedAt: number;
  // Trivia
  triviaQuestions?: GroupGameTriviaQuestion[];
  triviaAnswers?: Record<number, Record<string, { optionIndex: number; isCorrect: boolean; points: number }>>;
  roundStartedAt?: number;
  // Draw & Guess
  drawerId?: string;
  drawerName?: string;
  secretWord?: string;
  maskedWord?: string;
  strokes?: DrawStroke[];
  guesses?: { id: string; userId: string; userName: string; text: string; isCorrect: boolean; timestamp: number }[];
  roundWinners?: string[];
  // Truth or Dare
  selectedPlayerId?: string;
  selectedPlayerName?: string;
  truthOrDareMode?: 'truth' | 'dare' | null;
  truthOrDarePrompt?: string | null;
  truthOrDareHistory?: { id: string; playerName: string; mode: 'truth' | 'dare'; prompt: string; completed: boolean }[];
}

export interface Wallpaper {
  id: string;
  name: string;
  url: string;
  previewUrl: string;
  description: string;
  category: string;
}

export interface StickerItem {
  id: string;
  category: string;
  emojiIcon: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  audioUrl?: string;
  audioDuration?: number;
  gradientClass?: string;
}

export type MarketplaceCategory =
  | 'all'
  | 'tech'
  | 'fashion'
  | 'vehicles'
  | 'home'
  | 'gaming'
  | 'sports'
  | 'books'
  | 'food';

export type ProductCondition = 'new' | 'like_new' | 'good' | 'fair';

export interface MarketplaceProduct {
  id: string;
  title: string;
  price: number;
  currency?: string;
  description: string;
  category: MarketplaceCategory;
  condition: ProductCondition;
  imageUrl: string;
  location: string;
  sellerId: string;
  sellerName: string;
  sellerAvatarUrl: string;
  sellerUsername: string;
  sellerPhone?: string;
  createdAt: string;
  isAvailable: boolean;
}

export interface PollOption {
  id: string;
  text: string;
  votes: number;
  voters: string[];
}

export interface PollData {
  question: string;
  options: PollOption[];
  isAnonymous?: boolean;
}

export interface PrivateMessageData {
  text: string;
  pin: string;
  selfDestructSecs: number;
}

export interface StatusStory {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string;
  mediaUrl?: string;
  text?: string;
  timestamp: string;
  expiresAt: number;
  viewed?: boolean;
}

