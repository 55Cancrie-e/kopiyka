import { useMutation } from '@tanstack/react-query'
import { useReplaceSession } from '@/entities/session'
import { apiClient, type DeleteAccountInput } from '@/shared/api'
import { useSettings } from '@/shared/preferences'

/** Replaces the password; the account's other browsers are signed out. */
export function useChangePassword() {
  return useMutation({ mutationFn: apiClient.account.changePassword })
}

/**
 * Deletes the account and continues as a fresh guest. Forgets that a member was here in the same
 * step as the switch, so no "You've been signed out" notice follows a deletion on purpose.
 */
export function useDeleteAccount() {
  const replaceSession = useReplaceSession()
  const setWasMember = useSettings((state) => state.setWasMember)
  return useMutation({
    mutationFn: async (input: DeleteAccountInput) => {
      await apiClient.account.delete(input)
      return apiClient.session.ensure()
    },
    onSuccess: (guest) => {
      setWasMember(false)
      return replaceSession(guest)
    },
  })
}
