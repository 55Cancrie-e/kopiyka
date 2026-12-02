import { useMutation } from '@tanstack/react-query'
import { useReplaceSession } from '@/entities/session'
import { apiClient } from '@/shared/api'
import { useSettings } from '@/shared/preferences'

export type AuthMode = 'sign-up' | 'sign-in'

/** Signs up or signs in, then switches the app to the account (other cached data is dropped). */
export function useAuthenticate(mode: AuthMode) {
  const replaceSession = useReplaceSession()
  return useMutation({
    mutationFn: mode === 'sign-up' ? apiClient.auth.signUp : apiClient.auth.signIn,
    onSuccess: replaceSession,
  })
}

/**
 * Signs out and continues as a fresh guest. Forgets that a member was here in the same step as
 * the switch (until then the app still shows the member, who would set it again), so the
 * "You've been signed out" notice stays for sessions that end on their own.
 */
export function useSignOut() {
  const replaceSession = useReplaceSession()
  const setWasMember = useSettings((state) => state.setWasMember)
  return useMutation({
    mutationFn: async () => {
      await apiClient.auth.signOut()
      return apiClient.session.ensure()
    },
    onSuccess: (guest) => {
      setWasMember(false)
      return replaceSession(guest)
    },
  })
}
