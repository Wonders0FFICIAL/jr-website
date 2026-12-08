import type { PublicLeaderboardData, GuildSnapshot, Leaderboard, LadderResult, LevelingConfig, MemberInfo, Me, Period, XpResult, ModerationData, LoggingData, LoggingPatch, ModSettingsData, ModSettings, TicketsData, WarningsPage, CasesPage, TicketsPage, MediaItem, MediaLibrary, MediaScope, AutomodData, AutomodSettings, AppealsData, AppealSettings, AppealRow, MyAppeals, SecurityData, SecuritySettings } from './types'

/** Public URL of the bot's dashboard API (set VITE_NOOK_API_URL in Vercel). No trailing slash. */
export const API_URL: string = ((import.meta.env.VITE_NOOK_API_URL as string | undefined) ?? '').replace(/\/+$/, '')
export const DASHBOARD_CONFIGURED = API_URL.length > 0

export type BotConfig = { clientId: string; inviteUrl: string; avatarUrl: string | null }

const TOKEN_KEY = 'nook.dashboard.token'

export const tokenStore = {
  get(): string | null {
    try { return localStorage.getItem(TOKEN_KEY) } catch { return null }
  },
  set(t: string) {
    try { localStorage.setItem(TOKEN_KEY, t) } catch { /* private mode: session lasts until reload */ memoryToken = t }
  },
  clear() {
    memoryToken = null
    try { localStorage.removeItem(TOKEN_KEY) } catch { /* ignore */ }
  },
}
let memoryToken: string | null = null
const currentToken = () => tokenStore.get() ?? memoryToken

export class ApiError extends Error {
  status: number
  code: string
  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = currentToken()
  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'network', 'Could not reach the Nook server. Check your connection and try again.')
  }
  let data: unknown = null
  try { data = await res.json() } catch { /* empty body */ }
  if (!res.ok) {
    const d = (data ?? {}) as { error?: string; message?: string }
    throw new ApiError(res.status, d.error ?? 'error', d.message ?? 'Something went wrong.')
  }
  return data as T
}

/** Authenticated request that returns the raw Response (images, uploads). */
async function authFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const token = currentToken()
  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, { ...init, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(init.headers ?? {}) } })
  } catch {
    throw new ApiError(0, 'network', 'Could not reach the Nook server. Check your connection and try again.')
  }
  if (!res.ok) {
    let d: { error?: string; message?: string } = {}
    try { d = await res.json() } catch { /* empty body */ }
    throw new ApiError(res.status, d.error ?? 'error', d.message ?? 'Something went wrong.')
  }
  return res
}

/** Older bot versions don't send the public-leaderboard setting yet. */
const withLb = (l: LevelingConfig): LevelingConfig => ({ ...l, leaderboard: l.leaderboard ?? { public: false, slug: null } })

const g = (id: string) => `/api/guilds/${encodeURIComponent(id)}`

export const api = {
  loginUrl: () => `${API_URL}/auth/login`,
  config: () => request<BotConfig>('GET', '/api/config'),
  me: () => request<Me>('GET', '/api/me'),
  logout: () => request<{ ok: true }>('POST', '/auth/logout', {}),
  guild: async (id: string) => {
    const snap = await request<GuildSnapshot>('GET', g(id))
    return { ...snap, leveling: withLb(snap.leveling) }
  },
  saveLeveling: (id: string, changes: Partial<LevelingConfig>) =>
    request<{ leveling: LevelingConfig }>('PUT', `${g(id)}/leveling`, changes).then((r) => ({ leveling: withLb(r.leveling) })),
  leaderboard: (id: string, period: Period, page: number) =>
    request<Leaderboard>('GET', `${g(id)}/leveling/leaderboard?period=${period}&page=${page}`),
  member: (id: string, userId: string) => request<MemberInfo>('GET', `${g(id)}/leveling/members/${encodeURIComponent(userId)}`),
  applyLadder: (id: string) => request<LadderResult>('POST', `${g(id)}/leveling/ladder`, {}),
  moderation: (id: string) => request<ModerationData>('GET', `${g(id)}/moderation`),
  modSettings: (id: string) => request<ModSettingsData>('GET', `${g(id)}/moderation/settings`),
  saveModSettings: (id: string, patch: Partial<ModSettings>) => request<ModSettingsData>('PUT', `${g(id)}/moderation/settings`, patch),
  myAppeals: () => request<MyAppeals>('GET', '/api/appeal'),
  submitAppeal: (guildId: string, type: string, ref: string | null, a: { why: string; unban: string; extra: string }) => request<{ ok: true }>('POST', '/api/appeal', { guildId, type, ref, ...a }),
  appeals: (id: string, status: string, page: number) => request<AppealsData>('GET', `${g(id)}/appeals?status=${status}&page=${page}`),
  saveAppealSettings: (id: string, s: AppealSettings) => request<AppealsData>('PUT', `${g(id)}/appeals/settings`, s),
  decideAppeal: (id: string, appealId: string, decision: 'accept' | 'deny', note: string) => request<{ appeal: AppealRow }>('POST', `${g(id)}/appeals/${appealId}/decide`, { decision, note }),
  security: (id: string) => request<SecurityData>('GET', `${g(id)}/security`),
  saveSecurity: (id: string, s: SecuritySettings) => request<SecurityData>('PUT', `${g(id)}/security`, s),
  endRaid: (id: string) => request<SecurityData>('POST', `${g(id)}/security/raid/end`, {}),
  automod: (id: string) => request<AutomodData>('GET', `${g(id)}/automod`),
  saveAutomod: (id: string, settings: AutomodSettings) => request<AutomodData>('PUT', `${g(id)}/automod`, settings),
  logging: (id: string) => request<LoggingData>('GET', `${g(id)}/logging`),
  saveLogging: (id: string, patch: LoggingPatch) => request<LoggingData>('PUT', `${g(id)}/logging`, patch),
  media: (scope: MediaScope) => request<MediaLibrary>('GET', `/api/media?scope=${scope}`),
  renameMedia: (id: string, scope: MediaScope, name: string) => request<{ item: MediaItem }>('PUT', `/api/media/${id}`, { scope, name }),
  deleteMedia: (id: string, scope: MediaScope) => request<{ ok: true }>('DELETE', `/api/media/${id}?scope=${scope}`),
  copyMedia: (ids: string[] | null) => request<{ added: { from: string; name: string }[]; failed: { name: string; reason: string }[]; stopped: string | null; remaining: number }>('POST', '/api/media/copy', ids ? { ids } : {}),
  shareMedia: (id: string) => request<{ item: MediaItem }>('POST', `/api/media/${id}/share`, {}),
  mediaBlob: async (id: string, scope: MediaScope, thumb: boolean) =>
    (await authFetch(`/api/media/${id}/file?scope=${scope}${thumb ? '&thumb=1' : ''}`)).blob(),
  uploadMedia: async (file: File, o: { scope: MediaScope; name: string; type: 'sticker' | 'image' | 'gif' }) => {
    const q = `scope=${o.scope}&type=${o.type}&name=${encodeURIComponent(o.name)}`
    const res = await authFetch(`/api/media/upload?${q}`, { method: 'POST', body: file, headers: { 'Content-Type': file.type || 'application/octet-stream' } })
    return (await res.json()) as { item: MediaItem; renamed: boolean }
  },
  tickets: (id: string) => request<TicketsData>('GET', `${g(id)}/tickets`),
  warnings: (id: string, o: { page: number; q: string; userId?: string }) =>
    request<WarningsPage>('GET', `${g(id)}/moderation/warnings?page=${o.page}&q=${encodeURIComponent(o.q)}${o.userId ? `&userId=${encodeURIComponent(o.userId)}` : ''}`),
  cases: (id: string, o: { page: number; q: string; type: string }) =>
    request<CasesPage>('GET', `${g(id)}/moderation/cases?page=${o.page}&type=${o.type}&q=${encodeURIComponent(o.q)}`),
  removeWarning: (id: string, caseId: string) =>
    request<{ ok: true; caseId: string; total: number }>('DELETE', `${g(id)}/moderation/warnings/${encodeURIComponent(caseId)}`),
  ticketList: (id: string, o: { page: number; q: string; status: string; type: string }) =>
    request<TicketsPage>('GET', `${g(id)}/tickets/list?page=${o.page}&status=${o.status}&q=${encodeURIComponent(o.q)}${o.type ? `&type=${encodeURIComponent(o.type)}` : ''}`),
  publicLeaderboard: (key: string, period: Period, page: number) =>
    request<PublicLeaderboardData>('GET', `/api/public/leaderboard/${encodeURIComponent(key)}?period=${period}&page=${page}`),
  adjustXp: (id: string, body: { userId: string; mode: 'add' | 'remove' | 'set' | 'reset'; amount?: number }) =>
    request<XpResult>('POST', `${g(id)}/leveling/xp`, body),
}

export const guildIcon = (id: string, icon: string | null, size = 96) =>
  icon ? `https://cdn.discordapp.com/icons/${id}/${icon}.${icon.startsWith('a_') ? 'gif' : 'png'}?size=${size}` : null

export const userAvatar = (id: string, avatar: string | null, size = 64) =>
  avatar ? `https://cdn.discordapp.com/avatars/${id}/${avatar}.png?size=${size}` : null
