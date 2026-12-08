export type Progression = { a: number; b: number; c: number }
export type Reward = { level: number; roleId: string }
export type Announce = { enabled: boolean; channelId: string | null; message: string }

export type LevelingConfig = {
  enabled: boolean
  xpMin: number
  xpMax: number
  cooldownSec: number
  progression: Progression
  announce: Announce
  rewardMode: 'stack' | 'replace'
  rewards: Reward[]
  ignoredChannels: string[]
  ignoredRoles: string[]
  leaderboard: { public: boolean; slug: string | null }
}

export type ChannelInfo = { id: string; name: string; kind: 'text' | 'voice' | 'forum'; canSend: boolean }
export type RoleInfo = { id: string; name: string; color: string | null; problem: string | null }
export type LadderTier = { level: number; role: string; color: string; perk: string }
export type Ladder = { titles: string[]; tiers: LadderTier[] }
export type LadderResult = { created: string[]; matched: string[]; skipped: { name: string; reason: string }[]; added: number; leveling: LevelingConfig }
export type PublicRow = { rank: number; name: string; avatar: string | null; xp: number; level: number; title: string }
export type PublicLeaderboardData = { guild: { name: string; icon: string | null; memberCount: number }; period: Period; page: number; pageSize: number; total: number; pages: number; rows: PublicRow[]; updatedAt: string }
export type Preset = { id: string; label: string; a: number; b: number; c: number }
export type Limits = {
  MAX_LEVEL: number
  MAX_XP_PER_MESSAGE: number
  MAX_COOLDOWN_SEC: number
  MAX_REWARDS: number
  MAX_IGNORED: number
  MAX_MESSAGE_LENGTH: number
  MAX_COEFFICIENT: number
  MAX_MANUAL_XP: number
}

export type GuildSnapshot = {
  guild: { id: string; name: string; icon: string | null; memberCount: number }
  channels: ChannelInfo[]
  roles: RoleInfo[]
  leveling: LevelingConfig
  limits: Limits
  ladder: Ladder
  presets: Preset[]
  ranked: number
}

export type Me = {
  user: { id: string; username: string; globalName: string | null; avatar: string | null }
  guilds: { id: string; name: string; icon: string | null; owner: boolean; botIn: boolean }[]
  /** True when this account may use the sticker library. */
  media?: boolean
  expiresAt: string
}

export type LeaderboardRow = { rank: number; userId: string; username: string | null; xp: number; level: number }
export type Leaderboard = { period: Period; page: number; pageSize: number; total: number; rows: LeaderboardRow[] }
export type Period = 'alltime' | 'weekly' | 'monthly'

export type MemberInfo = {
  userId: string
  inServer: boolean
  isBot: boolean
  username: string | null
  xp: number
  level: number
  messages: number
  rank: number | null
  nextLevelAt: number | null
}

export type XpResult = {
  mode: 'add' | 'remove' | 'set' | 'reset'
  oldXp?: number
  newXp?: number
  oldLevel?: number
  newLevel?: number
  changed?: boolean
  grantedRoles?: string[]
  removedRoles?: string[]
  problems?: string[]
}

export type WarningRow = { caseId: string; userId: string; username: string | null; moderator: string | null; reason: string; severity: number; createdAt: string }
export type ModerationData = {
  total: number
  warnedMembers: number
  byDay: { date: string; count: number }[]
  recent: WarningRow[]
  top: { userId: string; username: string | null; count: number; points: number }[]
}
export type WarningsPage = { total: number; page: number; pageSize: number; rows: WarningRow[] }
export type CaseType = 'ban' | 'softban' | 'unban' | 'kick' | 'mute' | 'unmute' | 'warn' | 'warn_remove'
export type CaseRow = { caseId: string; type: CaseType; userId: string; username: string | null; moderator: string | null; reason: string; duration: string | null; active: boolean; expiresAt: string | null; createdAt: string }
export type CasesPage = { total: number; page: number; pageSize: number; rows: CaseRow[] }
export type TicketRow = { channelId: string; type: string; userId: string; username: string | null; status: string; createdAt: string; closedAt: string | null; channelName: string | null }
export type TicketsData = {
  stats: { open: number; closed: number; total: number }
  byType: { type: string; count: number }[]
  types: string[]
  recent: Omit<TicketRow, 'closedAt' | 'channelName'>[]
}
export type TicketsPage = { total: number; page: number; pageSize: number; rows: TicketRow[] }

export type LogKind = 'mod' | 'member' | 'joinleave' | 'message' | 'server' | 'voice'
export type LogChannel = { id: string; name: string; kind: 'text' | 'voice' | 'forum' | 'category'; canSend: boolean }
export type LoggingData = {
  channels: LogChannel[]
  kinds: { kind: LogKind; label: string; description: string; channelId: string | null; automatic: { id: string; name: string } | null; effective: { id: string; name: string } | null }[]
  groups: { title: string; events: { key: string; label: string; on: boolean }[] }[]
  ignored: string[]
}
export type LoggingPatch = { channels?: Partial<Record<LogKind, string | null>>; events?: Record<string, boolean>; ignored?: string[] }

export type EscalationTier = { points: number; action: 'mute' | 'kick' | 'ban'; duration: string | null }
export type ModSettings = { warnAlertPoints: number; decayDays: number; escalation: { enabled: boolean; tiers: EscalationTier[] }; lockStaffRoles: string[] }
export type ModSettingsData = {
  settings: ModSettings
  roles: { id: string; name: string; color: string | null }[]
  locked: { channelId: string; name: string | null; reason: string | null; by: string | null; lockedAt: string; expiresAt: string | null; lockdown: boolean }[]
  limits: { MAX_TIERS: number; MAX_POINTS: number; MAX_DECAY_DAYS: number; MAX_STAFF_ROLES: number }
}

export type MediaScope = 'personal' | 'shared'
export type MediaType = 'sticker' | 'image' | 'gif'
export type MediaItem = {
  id: string; name: string; type: MediaType; mime: string; size: number
  width: number | null; height: number | null; animated: boolean
  addedByName: string; mine: boolean; createdAt: string
}
export type MediaUsage = { count: number; bytes: number; maxCount: number; maxBytes: number }
export type MediaLibrary = {
  scope: MediaScope
  items: MediaItem[]
  usage: { personal: MediaUsage; shared: MediaUsage }
  limits: { maxFileBytes: number; nameMax: number; types: MediaType[] }
}

export type AutomodAction = 'delete' | 'warn' | 'mute'
export type AutomodSettings = {
  enabled: boolean
  muteMinutes: number
  warnSeverity: number
  ignoredChannels: string[]
  ignoredRoles: string[]
  spam: { enabled: boolean; messages: number; seconds: number; duplicates: number; action: AutomodAction }
  links: { enabled: boolean; mode: 'all' | 'invites'; allowed: string[]; action: AutomodAction }
  mentions: { enabled: boolean; max: number; action: AutomodAction }
  words: { enabled: boolean; list: string[]; action: AutomodAction }
}
export type AutomodData = {
  settings: AutomodSettings
  channels: { id: string; name: string; kind: 'text' | 'voice' | 'forum' | 'category' }[]
  roles: { id: string; name: string; color: string | null }[]
}

export type AppealType = 'ban' | 'mute' | 'warn'
export type AppealStatus = 'pending' | 'accepted' | 'denied'
export type AppealRow = {
  id: string; userId: string; username: string; avatar: string | null; type: AppealType; ref: string | null; reason: string | null
  answers: { why: string; unban: string; extra: string }
  status: AppealStatus; createdAt: string; decidedAt: string | null; decidedByTag: string | null; note: string | null
}
export type AppealSettings = { enabled: boolean; channelId: string | null; cooldownDays: number; intro: string; types: AppealType[] }
export type AppealsData = {
  settings: AppealSettings
  channels: { id: string; name: string; canSend: boolean }[]
  counts: Record<AppealStatus, number>
  items: AppealRow[]; total: number; page: number; status: AppealStatus | 'all'
}
export type MyAppeal = { guildId: string; guildName: string; icon: string | null; type: AppealType; ref: string | null; active: boolean; reason: string | null; intro: string | null
  canAppeal: boolean; waitUntil: string | null; until?: string; at?: string
  last: { status: AppealStatus; createdAt: string; decidedAt: string | null; note: string | null } | null }
export type MyAppeals = { appeals: MyAppeal[]; limits: { min: number; max: number } }

export type NukeKind = 'channels' | 'roles' | 'bans' | 'kicks'
export type NukeRule = { enabled: boolean; limit: number; seconds: number }
export type SecuritySettings = {
  alertChannelId: string | null
  raid: { enabled: boolean; joins: number; seconds: number; action: 'kick' | 'ban' | 'timeout'; durationMinutes: number
    newAccounts: { enabled: boolean; days: number; action: 'kick' | 'ban' } }
  nuke: { enabled: boolean; action: 'strip' | 'kick' | 'ban'; trusted: string[] } & Record<NukeKind, NukeRule>
}
export type SecurityData = {
  settings: SecuritySettings
  channels: { id: string; name: string; canSend: boolean }[]
  raid: { active: boolean; until: string | null; count: number }
  perms: { kick: boolean; ban: boolean; timeout: boolean; auditLog: boolean; manageRoles: boolean }
}
