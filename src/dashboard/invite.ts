import { useEffect, useState } from 'react'
import { DASHBOARD_CONFIGURED, api } from './api'
import type { BotConfig } from './api'

let cached: BotConfig | null | undefined
let inflight: Promise<BotConfig | null> | null = null

function load(): Promise<BotConfig | null> {
  if (cached !== undefined) return Promise.resolve(cached)
  if (!DASHBOARD_CONFIGURED) return Promise.resolve(null)
  inflight ??= api
    .config()
    .then((config) => (cached = config))
    .catch(() => null)
    .finally(() => {
      inflight = null
    })
  return inflight
}

export function useBotConfig(): BotConfig | null {
  const [config, setConfig] = useState<BotConfig | null>(cached ?? null)
  useEffect(() => {
    let live = true
    load().then((value) => {
      if (live) setConfig(value)
    })
    return () => {
      live = false
    }
  }, [])
  return config
}

export function useInvite(): string | null {
  return useBotConfig()?.inviteUrl || null
}

export function useBotAvatar(): string | null {
  return useBotConfig()?.avatarUrl || null
}

export const inviteFor = (invite: string, guildId: string) => `${invite}&guild_id=${guildId}&disable_guild_select=true`
