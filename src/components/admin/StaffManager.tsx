'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Button from '@/components/Button';
import { Field, TextInput } from '@/components/forms/FormField';

export interface StaffRow {
  id: number;
  email: string;
  display_name: string | null;
  role: 'admin' | 'teacher';
  is_active: boolean;
  is_super_admin: boolean;
  assigned_classes: string[];
}

export default function StaffManager({ initial, classOptions }: { initial: StaffRow[]; classOptions: string[] }) {
  const router = useRouter();
  const [staff, setStaff] = useState(initial);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'admin' | 'teacher'>('teacher');
  const [isSuperAdmin, setIsSuperAdmin] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newTempPassword, setNewTempPassword] = useState<{ email: string; password: string } | null>(null);
  const [pendingClass, setPendingClass] = useState<Record<number, string>>({});
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [savingSuperAdminId, setSavingSuperAdminId] = useState<number | null>(null);

  async function setActive(staffId: number, isActive: boolean) {
    setError(null);
    const res = await fetch(`/api/admin/staff/${staffId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || 'Failed to update account');
      return;
    }
    setStaff((prev) => prev.map((s) => (s.id === staffId ? { ...s, is_active: isActive } : s)));
    router.refresh();
  }

  async function setSuperAdmin(staffId: number, nextIsSuperAdmin: boolean) {
    setError(null);
    setSavingSuperAdminId(staffId);
    try {
      const res = await fetch(`/api/admin/staff/${staffId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isSuperAdmin: nextIsSuperAdmin }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to update account');
      setStaff((prev) => prev.map((s) => (s.id === staffId ? { ...s, is_super_admin: nextIsSuperAdmin } : s)));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update account');
    } finally {
      setSavingSuperAdminId(null);
    }
  }

  async function createStaff() {
    setCreating(true);
    setError(null);
    setNewTempPassword(null);
    try {
      const res = await fetch('/api/admin/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, role, isSuperAdmin: role === 'admin' ? isSuperAdmin : undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to create account');
      setNewTempPassword({ email, password: data.tempPassword });
      setStaff((prev) => [
        ...prev,
        { id: data.id, email, display_name: null, role, is_active: true, is_super_admin: role === 'admin' ? isSuperAdmin : true, assigned_classes: [] },
      ]);
      setEmail('');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create account');
    } finally {
      setCreating(false);
    }
  }

  async function addClass(staffId: number) {
    const className = pendingClass[staffId];
    if (!className) return;
    await fetch(`/api/admin/staff/${staffId}/assignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ className }),
    });
    setStaff((prev) => prev.map((s) => (s.id === staffId ? { ...s, assigned_classes: [...s.assigned_classes, className] } : s)));
    setPendingClass((prev) => ({ ...prev, [staffId]: '' }));
    router.refresh();
  }

  async function deleteStaff(s: StaffRow) {
    const label = s.display_name || s.email;
    if (
      !window.confirm(
        `Permanently delete ${label}'s account? This removes it completely and cannot be undone. Only do this for a duplicate or an account created in error — a real (even former) staff member should be Deactivated instead, which keeps their history intact.`
      )
    ) {
      return;
    }
    setDeletingId(s.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/staff/${s.id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to delete account');
      setStaff((prev) => prev.filter((row) => row.id !== s.id));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete account');
    } finally {
      setDeletingId(null);
    }
  }

  async function removeClass(staffId: number, className: string) {
    await fetch(`/api/admin/staff/${staffId}/assignments`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ className }),
    });
    setStaff((prev) => prev.map((s) => (s.id === staffId ? { ...s, assigned_classes: s.assigned_classes.filter((c) => c !== className) } : s)));
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-md border border-sand-line bg-paper p-6 shadow-soft">
        <h2 className="font-display text-lg font-semibold text-ink">Create staff account</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Field label="Email" htmlFor="staff-email" required>
            <TextInput id="staff-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Role" htmlFor="staff-role">
            <select
              id="staff-role"
              value={role}
              onChange={(e) => setRole(e.target.value as 'admin' | 'teacher')}
              className="rounded-sm border border-sand-line bg-white px-4 py-2.5 text-[15px] text-ink"
            >
              <option value="teacher">Teacher</option>
              <option value="admin">Admin</option>
            </select>
          </Field>
          <div className="flex items-end">
            <Button type="button" variant="primary" onClick={createStaff} disabled={creating || !email.trim()}>
              {creating ? 'Creating…' : 'Create account'}
            </Button>
          </div>
        </div>
        {role === 'admin' && (
          <label className="mt-3 flex items-center gap-2 text-sm text-ink">
            <input type="checkbox" checked={isSuperAdmin} onChange={(e) => setIsSuperAdmin(e.target.checked)} />
            Super admin — can also open the Budget Tracker. Uncheck this for an admin login (e.g. the Principal) that should see everything else but not the school&apos;s finances.
          </label>
        )}
        {error && <p className="mt-3 font-semibold text-orange-deep">{error}</p>}
        {newTempPassword && (
          <p className="mt-4 rounded-md border border-teal/30 bg-aqua/50 px-4 py-3 text-sm text-teal-deep">
            Account created for <strong>{newTempPassword.email}</strong>. Temporary password (shown once, copy it now):{' '}
            <code className="rounded bg-white px-2 py-0.5 font-bold">{newTempPassword.password}</code>
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3">
        {staff.map((s) => (
          <div key={s.id} className={`rounded-md border border-sand-line bg-paper p-4 shadow-soft ${s.is_active ? '' : 'opacity-60'}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-semibold text-ink">{s.display_name || s.email}</span>
                <span className="ml-2 rounded-full bg-teal/10 px-2 py-0.5 text-xs font-bold capitalize text-teal-deep">{s.role}</span>
                {s.role === 'admin' && s.is_super_admin && (
                  <span className="ml-2 rounded-full bg-orange/20 px-2 py-0.5 text-xs font-bold text-orange-deep">Super admin</span>
                )}
                {!s.is_active && (
                  <span className="ml-2 rounded-full bg-orange/20 px-2 py-0.5 text-xs font-bold text-orange-deep">Deactivated</span>
                )}
              </div>
              <div className="flex items-center gap-3">
                {s.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => setSuperAdmin(s.id, !s.is_super_admin)}
                    disabled={savingSuperAdminId === s.id}
                    className="text-xs font-semibold text-teal-deep hover:underline disabled:opacity-50"
                  >
                    {savingSuperAdminId === s.id ? 'Saving…' : s.is_super_admin ? 'Remove Budget Tracker access' : 'Grant Budget Tracker access'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActive(s.id, !s.is_active)}
                  className={`text-xs font-semibold hover:underline ${s.is_active ? 'text-orange-deep' : 'text-teal-deep'}`}
                >
                  {s.is_active ? 'Deactivate' : 'Reactivate'}
                </button>
                <button
                  type="button"
                  onClick={() => deleteStaff(s)}
                  disabled={deletingId === s.id}
                  className="text-xs font-semibold text-red-600 hover:underline disabled:opacity-50"
                >
                  {deletingId === s.id ? 'Deleting…' : 'Delete'}
                </button>
              </div>
            </div>
            {s.role === 'teacher' && (
              <div className="mt-3">
                <p className="text-xs font-bold uppercase tracking-wide text-ink-soft">Assigned classes</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {s.assigned_classes.map((c) => (
                    <span key={c} className="flex items-center gap-1 rounded-full bg-sand/60 px-3 py-1 text-xs font-semibold text-ink">
                      {c}
                      <button type="button" onClick={() => removeClass(s.id, c)} className="text-orange-deep hover:underline">
                        ✕
                      </button>
                    </span>
                  ))}
                  {s.assigned_classes.length === 0 && <span className="text-xs text-ink-soft">No classes assigned yet.</span>}
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <select
                    value={pendingClass[s.id] ?? ''}
                    onChange={(e) => setPendingClass((prev) => ({ ...prev, [s.id]: e.target.value }))}
                    className="rounded-sm border border-sand-line bg-white px-2 py-1 text-sm"
                  >
                    <option value="">Add a class…</option>
                    {classOptions
                      .filter((c) => !s.assigned_classes.includes(c))
                      .map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                  </select>
                  <button type="button" onClick={() => addClass(s.id)} disabled={!pendingClass[s.id]} className="text-xs font-semibold text-teal-deep hover:underline disabled:opacity-40">
                    Add
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
        {staff.length === 0 && <p className="text-sm text-ink-soft">No staff accounts yet.</p>}
      </div>
    </div>
  );
}
