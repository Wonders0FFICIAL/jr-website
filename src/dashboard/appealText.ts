import type { AppealType } from './types'

export const APPEAL_TEXT: Record<AppealType, { noun: string; title: string; why: string; unban: string; staffWhy: string; staffUnban: string; accept: string; confirm: string }> = {
  ban: { noun: 'Ban', title: 'Ban', why: 'Why were you banned?', unban: 'Why should you be unbanned?', staffWhy: 'Why were they banned?', staffUnban: 'Why should they be unbanned?', accept: 'Accept and unban', confirm: 'Unban them' },
  mute: { noun: 'Mute', title: 'Mute', why: 'Why were you muted?', unban: 'Why should the mute be lifted?', staffWhy: 'Why were they muted?', staffUnban: 'Why should the mute be lifted?', accept: 'Accept and unmute', confirm: 'Unmute them' },
  warn: { noun: 'Warning', title: 'Warning', why: 'Why were you warned?', unban: 'Why should the warning be removed?', staffWhy: 'Why were they warned?', staffUnban: 'Why should the warning be removed?', accept: 'Accept and remove warning', confirm: 'Remove the warning' }
}
