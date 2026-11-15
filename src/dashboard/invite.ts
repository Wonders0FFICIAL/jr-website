import { useEffect, useState } from 'react'
import { DASHBOARD_CONFIGURED, api } from './api'

let cached: string | null | undefined
let inflight: Promise<string | null> | null = null

function load(): Promise<string | null> {
  if (cached !== undefined) return Promise.resolve(cached)
  if (!DASHBOARD_CONFIGURED) return Promise.resolve(null)
  inflight ??= api.config().then((c) => (cached = c.inviteUrl || null)).catch(() => null).finally(() => { inflight = null })
  return inflight
}

/** The "Add to Discord" link, from the bot. null until loaded, or if the bot can't be reached. */
export function useInvite(): string | null {
  const [url, setUrl] = useState<string | null>(cached ?? null)
  useEffect(() => {
    let live = true
    load().then((u) => live && setUrl(u))
    return () => { live = false }
  }, [])
  return url
}

/** Invite link that preselects a server. */
export const inviteFor = (invite: string, guildId: string) => `${invite}&guild_id=${guildId}&disable_guild_select=true`
