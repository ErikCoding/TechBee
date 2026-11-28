import type { AdminAuthUser } from '@/lib/firebase-admin-auth'
import type { AdminUserRow, UserRole } from '@/lib/types'

export type StoredAdminUserProfile = {
  id: string
  name?: string
  email?: string
  role?: UserRole
  accountStatus?: 'active' | 'deactivated' | 'deleted'
  deactivatedAt?: number
  deactivatedBy?: string
  initials?: string
  avatarColor?: string
  photoUrl?: string
  createdAt?: number
  /** Połączenia rodzic ↔ uczeń (ustawiane przy wykorzystaniu kodu — patrz app/api/family/redeem-link-code). */
  linkedParentIds?: string[]
  linkedStudentIds?: string[]
}

/** Konta połączone z danym użytkownikiem: dla ucznia — rodzice, dla rodzica — uczniowie (z obu kierunków powiązania). */
function linkedAccountsFor(profile: StoredAdminUserProfile, byId: Map<string, StoredAdminUserProfile>, all: StoredAdminUserProfile[]) {
  const ids = new Set<string>()
  if (profile.role === 'student') {
    for (const id of profile.linkedParentIds ?? []) ids.add(id)
    for (const other of all) if (other.role === 'parent' && other.linkedStudentIds?.includes(profile.id)) ids.add(other.id)
  } else if (profile.role === 'parent') {
    for (const id of profile.linkedStudentIds ?? []) ids.add(id)
    for (const other of all) if (other.role === 'student' && other.linkedParentIds?.includes(profile.id)) ids.add(other.id)
  }
  return [...ids]
    .map((id) => byId.get(id))
    .filter((p): p is StoredAdminUserProfile => Boolean(p) && p!.accountStatus !== 'deleted')
    .map((p) => ({ id: p.id, name: p.name ?? 'Bez nazwy', email: p.email ?? '' }))
}

function joinedLabel(createdAt: number | undefined): string {
  return createdAt
    ? new Date(createdAt).toLocaleDateString('pl-PL', { day: 'numeric', month: 'short', year: 'numeric' })
    : '—'
}

export function buildAdminUserRows(
  profiles: StoredAdminUserProfile[],
  authUsers: AdminAuthUser[],
): AdminUserRow[] {
  const authByUid = new Map(authUsers.map((user) => [user.uid, user]))
  const profilesById = new Map(profiles.map((profile) => [profile.id, profile]))

  return profiles
    // Tombstones of permanently deleted accounts (see account-deletion finalization) are not users any more.
    .filter((profile) => profile.accountStatus !== 'deleted')
    .map((profile) => {
      const authUser = authByUid.get(profile.id)
      const disabled = Boolean(authUser?.disabled || profile.accountStatus === 'deactivated')
      return {
        id: profile.id,
        name: profile.name ?? 'Bez nazwy',
        initials: profile.initials ?? '??',
        avatarColor: profile.avatarColor ?? '#94A3B8',
        ...(profile.photoUrl ? { photoUrl: profile.photoUrl } : {}),
        email: authUser?.email ?? profile.email ?? '—',
        emailVerified: authUser ? authUser.emailVerified : null,
        role: profile.role ?? 'student',
        status: disabled ? 'suspended' as const : 'active' as const,
        disabled,
        accountStatus: profile.accountStatus === 'deactivated' ? 'deactivated' as const : 'active' as const,
        ...(profile.deactivatedAt ? { deactivatedAt: profile.deactivatedAt } : {}),
        ...(profile.deactivatedBy ? { deactivatedBy: profile.deactivatedBy } : {}),
        linkedAccounts: linkedAccountsFor(profile, profilesById, profiles),
        joined: joinedLabel(profile.createdAt),
        createdAt: profile.createdAt ?? 0,
        // Per-user lesson counts aren't cheaply computable without an
        // aggregate query/Cloud Function yet.
        lessons: 0,
      } satisfies AdminUserRow
    })
    .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
}

export async function buildAdminUserRowsWithOptionalAuthLookup(
  profiles: StoredAdminUserProfile[],
  lookupAuthUsers: (uids: string[]) => Promise<AdminAuthUser[]>,
  onLookupFailed?: (err: unknown) => void,
): Promise<AdminUserRow[]> {
  try {
    const authUsers = await lookupAuthUsers(profiles.map((profile) => profile.id))
    return buildAdminUserRows(profiles, authUsers)
  } catch (err) {
    onLookupFailed?.(err)
    return buildAdminUserRows(profiles, [])
  }
}
