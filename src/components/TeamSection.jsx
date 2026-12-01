import { useCallback, useEffect, useState } from 'react'
import Badge from './Badge'
import Icon from './Icon'
import TeamMemberDialog from './TeamMemberDialog'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useAdminConfirm } from '../context/AdminConfirmContext'
import { teamDeleteMember } from '../lib/api'
import { formatDate } from '../lib/constants'
import { roleInfo } from '../lib/roles'

const ORDER = { owner: 0, admin: 1, manager: 2 }

export default function TeamSection() {
  const { profile } = useAuth()
  const { notify } = useToast()
  const { confirmAsAdmin } = useAdminConfirm()
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [dialog, setDialog] = useState(null)   // { mode, member }

  const load = useCallback(async () => {
    const { data } = await supabase.from('profiles').select('id, full_name, email, role, created_at').order('created_at')
    setMembers((data || []).sort((a, b) => (ORDER[a.role] ?? 3) - (ORDER[b.role] ?? 3) || a.created_at.localeCompare(b.created_at)))
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  async function remove(m) {
    const isAdmin = m.role === 'admin'
    const done = await confirmAsAdmin({
      superAdmin: isAdmin,
      title: isAdmin ? 'Remove an admin' : 'Remove team member',
      message: `Remove ${m.full_name}${m.email ? ` (${m.email})` : ''}? Their login stops working straight away. Records they created (payments, tenants, requests) are not affected. This cannot be undone.`,
      confirmLabel: 'Yes, remove',
      danger: true,
      run: (password) => teamDeleteMember(m.id, password, isAdmin),
    })
    if (done) { notify(`${m.full_name} was removed.`); load() }
  }

  function closeDialog(changed) {
    setDialog(null)
    if (changed) load()
  }

  return (
    <>
      <div className="card form-card settings-section">
        <h3>Roles</h3>
        <p className="stat-sub">
          <strong>Super admin</strong> is the original admin. <strong>Admins</strong> can sign in and their password works for
          every delete and edit verification, exactly like the super admin&rsquo;s. Removing or demoting an admin, or
          resetting an admin&rsquo;s password, needs the <strong>super admin&rsquo;s password</strong>.
          <strong> Managers</strong> are regular staff.
        </p>
      </div>

      <div className="card table-card settings-section">
        <div className="table-card-head">
          <h3>Team ({members.length})</h3>
          <div className="head-tools">
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setDialog({ mode: 'add' })}>+ Add team member</button>
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Added</th><th></th></tr></thead>
            <tbody>
              {!loading && members.length === 0 && <tr><td colSpan={5} className="empty-state">No team members found.</td></tr>}
              {members.map((m) => {
                const info = roleInfo(m.role)
                const isMe = m.id === profile?.id
                const locked = m.role === 'owner' || isMe
                return (
                  <tr key={m.id}>
                    <td className="cell-strong">{m.full_name}{isMe && <span className="cell-muted"> (you)</span>}</td>
                    <td className="cell-muted">{m.email || '—'}</td>
                    <td><Badge color={info.color}>{info.label}</Badge></td>
                    <td className="cell-muted">{formatDate((m.created_at || '').slice(0, 10))}</td>
                    <td className="row-actions">
                      {locked ? (
                        <span className="cell-muted" style={{ fontSize: 12 }}>{m.role === 'owner' ? 'Cannot be changed' : 'Use My Account'}</span>
                      ) : (
                        <>
                          <a href="#" title="Edit name / role" onClick={(e) => { e.preventDefault(); setDialog({ mode: 'edit', member: m }) }}><Icon name="edit" size={16} /></a>
                          <a href="#" title="Set a new password" onClick={(e) => { e.preventDefault(); setDialog({ mode: 'password', member: m }) }}><Icon name="lock" size={16} /></a>
                          <a href="#" title="Remove" onClick={(e) => { e.preventDefault(); remove(m) }}><Icon name="trash" size={16} /></a>
                        </>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {dialog && <TeamMemberDialog mode={dialog.mode} member={dialog.member} onClose={closeDialog} />}
    </>
  )
}
