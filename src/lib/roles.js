/**
 * Database role -> what the person sees.
 *   owner   = the SUPER ADMIN (the original admin)
 *   admin   = admin: same verification powers, but needs the super admin's password
 *             to remove or demote a fellow admin
 *   manager = regular staff
 */
export function roleInfo(role) {
  if (role === 'owner') return { label: 'Super admin', color: 'violet' }
  if (role === 'admin') return { label: 'Admin', color: 'blue' }
  return { label: 'Manager', color: 'gray' }
}

export const isAdminRole = (role) => role === 'owner' || role === 'admin'
