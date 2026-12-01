import { useEffect, useRef, useState } from 'react'
import Icon from './Icon'
import PasswordInput from './PasswordInput'
import { useToast } from '../context/ToastContext'
import { teamCreateMember, teamSetPassword, teamUpdateMember } from '../lib/api'

/**
 * One dialog for three jobs:
 *   mode="add"       create a login (name, email, temporary password, role)
 *   mode="edit"      change a member's name / role
 *   mode="password"  set a new password for a member
 * Every job ends with a password check done by the database:
 *   - the super admin's password when it touches a fellow ADMIN (demote, reset password)
 *   - otherwise any admin's password
 */
export default function TeamMemberDialog({ mode, member, onClose }) {
  const { notify } = useToast()
  const [name, setName] = useState(member?.full_name || '')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState(member?.role === 'admin' ? 'admin' : 'manager')
  const [newPassword, setNewPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [adminPassword, setAdminPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const firstRef = useRef(null)

  useEffect(() => { firstRef.current?.focus() }, [])
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && !busy) onClose(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [busy, onClose])

  // Whose password must vouch for this?
  const needsSuper =
    (mode === 'edit' && member?.role === 'admin' && role === 'manager') ||
    (mode === 'password' && member?.role === 'admin')
  const pwLabel = needsSuper ? 'Super admin password' : 'Your admin password'

  const titles = { add: 'Add a team member', edit: `Edit ${member?.full_name || ''}`, password: `New password for ${member?.full_name || ''}` }
  const submitLabels = { add: 'Create account', edit: 'Save changes', password: 'Set password' }

  async function submit(e) {
    e.preventDefault()
    setError('')

    if (mode !== 'password' && !name.trim()) { setError('Enter a name.'); return }
    if (mode === 'add' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) { setError('Enter a valid email address.'); return }
    if (mode === 'add' || mode === 'password') {
      if (newPassword.length < 8) { setError('The password must be at least 8 characters.'); return }
      if (newPassword !== confirm) { setError('The two passwords do not match.'); return }
    }
    if (!adminPassword) { setError(`Enter the ${needsSuper ? 'super admin' : 'admin'} password.`); return }

    setBusy(true)
    let result
    if (mode === 'add') {
      result = await teamCreateMember({ name: name.trim(), email: email.trim(), password: newPassword, role }, adminPassword)
    } else if (mode === 'edit') {
      result = await teamUpdateMember(member.id, { name: name.trim(), role }, adminPassword, needsSuper)
    } else {
      result = await teamSetPassword(member.id, newPassword, adminPassword, needsSuper)
    }
    setBusy(false)

    if (!result.ok) {
      setError(result.error)
      if (result.code === 'bad_password') setAdminPassword('')
      return
    }
    notify(mode === 'add' ? `${name.trim()} can now sign in.`
      : mode === 'edit' ? 'Team member updated.'
      : `Password changed for ${member.full_name}. They have been signed out.`)
    onClose(true)
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose(false) }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={titles[mode]}>
        <div className="modal-head">
          <span className="modal-icon"><Icon name={mode === 'password' ? 'lock' : 'user'} size={20} /></span>
          <div><h3>{titles[mode]}</h3></div>
        </div>

        <form onSubmit={submit} noValidate autoComplete="off">
          {mode !== 'password' && (
            <div className="field">
              <label htmlFor="tm-name">Full name</label>
              <input id="tm-name" ref={firstRef} value={name} onChange={(e) => setName(e.target.value)} />
            </div>
          )}

          {mode === 'add' && (
            <div className="field">
              <label htmlFor="tm-email">Email (they sign in with this)</label>
              <input id="tm-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" />
            </div>
          )}

          {mode !== 'password' && (
            <div className="field">
              <label htmlFor="tm-role">Role</label>
              <select id="tm-role" value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="manager">Manager (regular staff)</option>
                <option value="admin">Admin (same privileges as an admin)</option>
              </select>
              <small className="cell-muted">
                {role === 'admin'
                  ? 'Their password will also work for delete and edit verification. Only the super admin can later remove or demote them.'
                  : 'Can use the app, but needs an admin to enter a password for protected actions.'}
              </small>
            </div>
          )}

          {(mode === 'add' || mode === 'password') && (
            <>
              <div className="field">
                <label htmlFor="tm-pw">{mode === 'add' ? 'Temporary password (min. 8 characters)' : 'New password (min. 8 characters)'}</label>
                <PasswordInput id="tm-pw" ref={mode === 'password' ? firstRef : undefined} value={newPassword}
                       onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" />
              </div>
              <div className="field">
                <label htmlFor="tm-pw2">Repeat password</label>
                <PasswordInput id="tm-pw2" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
              </div>
            </>
          )}

          <div className="field">
            <label htmlFor="tm-admin">{pwLabel}</label>
            <PasswordInput id="tm-admin" value={adminPassword} autoComplete="off"
                   onChange={(e) => { setAdminPassword(e.target.value); setError('') }} placeholder="••••••••" />
            {needsSuper && <small className="cell-muted">Changing an admin needs the super admin’s password. Ask the super admin to type it.</small>}
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <div className="modal-actions">
            <button type="button" className="btn btn-outline" onClick={() => onClose(false)} disabled={busy}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Working…' : submitLabels[mode]}</button>
          </div>
        </form>
      </div>
    </div>
  )
}
