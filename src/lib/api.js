import { supabase } from '../supabaseClient'

/**
 * Make sure every billable tenant has a monthly charge row for every month up
 * to the current one. Idempotent - cheap to call on every billing page load.
 */
export async function ensureCharges() {
  const { error } = await supabase.rpc('ensure_monthly_charges')
  if (error) console.error('ensure_monthly_charges failed:', error.message)
}

export async function getSettings() {
  const { data, error } = await supabase.from('settings').select('*').eq('id', 1).single()
  if (error) console.error('Could not load settings:', error.message)
  return data
}

/* ------------------------------------------------------------------
 * Admin-protected actions. These call database functions that re-check the
 * admin password themselves; direct delete/edit on these tables is blocked.
 * Each returns { ok: true } or { ok: false, error, code }.
 * ------------------------------------------------------------------ */
const ADMIN_ERRORS = {
  bad_password: 'Incorrect admin password.',
  not_found: 'That record no longer exists.',
  invalid_amount: 'The amount must be more than zero and the date must be valid.',
  not_allowed: 'Only admins can do that.',
  invalid_role: 'Choose Manager or Admin.',
  invalid: 'Check the name and the email address.',
  weak_password: 'The password must be at least 8 characters.',
  email_taken: 'Someone already has an account with that email.',
  cannot_edit_owner: 'The super admin cannot be changed here.',
  cannot_edit_self: 'You cannot change your own role or reset your own password here. Use My Account instead.',
  cannot_delete_self: 'You cannot remove your own account.',
}

async function callAdmin(fn, args, { badPassword } = {}) {
  const { data, error } = await supabase.rpc(fn, args)
  if (error) return { ok: false, error: error.message }
  if (data === 'ok') return { ok: true }
  const message = data === 'bad_password' && badPassword ? badPassword : ADMIN_ERRORS[data]
  return { ok: false, code: data, error: message || 'Something went wrong.' }
}

export const adminDeleteTenant = (id, password) =>
  callAdmin('admin_delete_tenant', { p_tenant_id: Number(id), p_password: password })

export const adminDeletePayment = (id, password) =>
  callAdmin('admin_delete_payment', { p_payment_id: Number(id), p_password: password })

export const adminUpdatePayment = (id, { amount, payment_date, method, notes }, password) =>
  callAdmin('admin_update_payment', {
    p_payment_id: Number(id),
    p_amount: Number(amount),
    p_payment_date: payment_date,
    p_method: method,
    p_notes: notes || null,
    p_password: password,
  })

/**
 * Change a unit's rent from a given month onward (effectiveFrom = 'YYYY-MM-01').
 * Bills from that month on are recalculated; earlier bills are untouched.
 * A month in the past needs the admin password (pass it as `password`).
 */
export const setUnitRent = (unitId, newRent, effectiveFrom, password = null) =>
  callAdmin('set_unit_rent', {
    p_unit_id: Number(unitId),
    p_new_rent: Number(newRent),
    p_effective_from: effectiveFrom,
    p_password: password,
  })

/**
 * Read every row of a query, 1000 at a time (Supabase returns at most 1000 rows
 * per request). `build` must return a fresh query each call, with a stable order:
 *   const rows = await fetchAll(() => supabase.from('payments').select('*').order('id'))
 */
export async function fetchAll(build, pageSize = 1000) {
  const out = []
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await build().range(from, from + pageSize - 1)
    if (error) throw new Error(error.message)
    out.push(...(data || []))
    if (!data || data.length < pageSize) break
  }
  return out
}

/* ------------------------------------------------------------------
 * Team & admins (Settings). `superAdmin: true` means the password being
 * sent must be the SUPER ADMIN's (needed to change or remove a fellow admin).
 * ------------------------------------------------------------------ */
const pwMessage = (superAdmin) => ({ badPassword: superAdmin ? 'Incorrect super admin password.' : 'Incorrect admin password.' })

export const teamCreateMember = ({ name, email, password, role }, adminPassword) =>
  callAdmin('team_create_member', {
    p_name: name, p_email: email, p_password: password, p_role: role, p_admin_password: adminPassword,
  }, pwMessage(false))

export const teamUpdateMember = (id, { name, role }, password, superAdmin = false) =>
  callAdmin('team_update_member', { p_user_id: id, p_name: name, p_role: role, p_password: password }, pwMessage(superAdmin))

export const teamDeleteMember = (id, password, superAdmin = false) =>
  callAdmin('team_delete_member', { p_user_id: id, p_password: password }, pwMessage(superAdmin))

export const teamSetPassword = (id, newPassword, password, superAdmin = false) =>
  callAdmin('team_set_password', { p_user_id: id, p_new_password: newPassword, p_password: password }, pwMessage(superAdmin))
