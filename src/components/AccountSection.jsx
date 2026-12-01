import { useState } from 'react'
import Badge from './Badge'
import PasswordInput from './PasswordInput'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { roleInfo } from '../lib/roles'

export default function AccountSection() {
  const { session, profile, refreshProfile } = useAuth()
  const { notify } = useToast()
  const [name, setName] = useState(profile?.full_name || '')
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState([])
  const [busy, setBusy] = useState(false)
  const info = roleInfo(profile?.role)

  async function saveName(e) {
    e.preventDefault()
    if (!name.trim()) { setErrors(['Enter your name.']); return }
    setErrors([])
    const { error } = await supabase.from('profiles').update({ full_name: name.trim() }).eq('id', profile.id)
    if (error) { notify('Could not save: ' + error.message, 'error'); return }
    await refreshProfile()
    notify('Name updated.')
  }

  async function changePassword(e) {
    e.preventDefault()
    const errs = []
    if (!current) errs.push('Enter your current password.')
    if (next.length < 8) errs.push('The new password must be at least 8 characters.')
    if (next !== confirm) errs.push('The two new passwords do not match.')
    setErrors(errs)
    if (errs.length) return

    setBusy(true)
    // prove it is really them before changing anything
    const { error: checkError } = await supabase.auth.signInWithPassword({ email: session.user.email, password: current })
    if (checkError) { setBusy(false); setErrors(['Your current password is incorrect.']); return }
    const { error } = await supabase.auth.updateUser({ password: next })
    setBusy(false)
    if (error) { setErrors([error.message]); return }
    setCurrent(''); setNext(''); setConfirm('')
    notify('Password changed.')
  }

  return (
    <>
      {errors.length > 0 && <div className="alert alert-error">{errors.join(' ')}</div>}

      <form onSubmit={saveName} noValidate className="card form-card settings-section">
        <h3>My account</h3>
        <p className="stat-sub">Signed in as <strong>{session?.user?.email}</strong> &middot; <Badge color={info.color}>{info.label}</Badge></p>
        <div className="form-grid">
          <div className="field">
            <label>Your name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
        </div>
        <div className="form-actions"><button type="submit" className="btn btn-primary">Save name</button></div>
      </form>

      <form onSubmit={changePassword} noValidate className="card form-card settings-section">
        <h3>Change my password</h3>
        <p className="stat-sub">
          {profile?.role === 'manager'
            ? 'Use a password only you know.'
            : 'This is also the password you type to approve deletes and edits, so keep it private.'}
        </p>
        <div className="form-grid">
          <div className="field"><label>Current password</label><PasswordInput value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" /></div>
          <div className="field"><label>New password (min. 8 characters)</label><PasswordInput value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" /></div>
          <div className="field"><label>Repeat new password</label><PasswordInput value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" /></div>
        </div>
        <div className="form-actions"><button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button></div>
      </form>
    </>
  )
}
