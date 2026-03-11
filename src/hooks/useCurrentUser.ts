import { useState, useEffect } from 'react'
import type { CurrentUser } from '../types/DataverseTypes'
import { DataverseService } from '../services/DataverseService'
import { ROLE_NAMES } from '../config/dataverse'

interface UseCurrentUserResult {
  user: CurrentUser | null
  loading: boolean
  error: string | null
}

export function useCurrentUser(): UseCurrentUserResult {
  const [user, setUser] = useState<CurrentUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    let cancelled = false

    async function fetchUser() {
      try {
        const whoAmI = await DataverseService.whoAmI()

        if (cancelled) return

        if (!whoAmI) {
          throw new Error('WhoAmI returned no data')
        }

        const userWithRoles = await DataverseService.getCurrentUserWithRoles(whoAmI.UserId)

        if (cancelled) return

        if (!userWithRoles) {
          throw new Error('Could not fetch user roles')
        }

        const isAdmin = userWithRoles.systemuserroles_association.some(
          (role) => role.name === ROLE_NAMES.admin,
        )

        const currentUser: CurrentUser = {
          id: whoAmI.UserId,
          fullName: userWithRoles.fullname,
          email: userWithRoles.internalemailaddress,
          role: isAdmin ? 'admin' : 'employee',
        }

        setUser(currentUser)
        setError(null)
      } catch (err) {
        if (cancelled) return
        const message = err instanceof Error ? err.message : 'Unknown error'
        setError(message)
        setUser(null)
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    fetchUser()

    return () => {
      cancelled = true
      controller.abort()
    }
  }, [])

  return { user, loading, error }
}
