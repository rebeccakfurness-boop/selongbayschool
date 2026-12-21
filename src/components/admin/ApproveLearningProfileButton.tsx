'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import SignaturePad, { type SignaturePadHandle } from '@/components/SignaturePad';
import Button from '@/components/Button';
import { Field, TextInput } from '@/components/forms/FormField';

/** Admin-only toggle between 'draft' and 'approved' — mirrors MarkInvoicePaidButton's shape, with
 * one extra step: the first time this admin approves any report, the server has no stored
 * signature for them yet and replies with code SIGNATURE_REQUIRED, so this opens an inline
 * sign-and-approve panel instead of just retrying. Every approval after that (by the same admin,
 * on any report) is the original one-click toggle, since the server reuses the signature it saved. */
export default function ApproveLearningProfileButton({ profileId, status }: { profileId: number; status: 'draft' | 'approved' }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signing, setSigning] = useState(false);
  const [signedByName, setSignedByName] = useState('');
  const padRef = useRef<SignaturePadHandle>(null);

  async function submitStatus(nextStatus: 'draft' | 'approved', signature?: { signatureDataUrl: string; signedByName: string }) {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/learning-profiles/${profileId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus, ...signature }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.code === 'SIGNATURE_REQUIRED') {
          setSigning(true);
          return;
        }
        throw new Error(data.error || `Failed to update status (${res.status}).`);
      }
      setSigning(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setSaving(false);
    }
  }

  function toggle() {
    submitStatus(status === 'approved' ? 'draft' : 'approved');
  }

  function signAndApprove() {
    const pad = padRef.current;
    if (!pad || pad.isEmpty()) {
      setError('Draw your signature first.');
      return;
    }
    if (!signedByName.trim()) {
      setError('Enter your name.');
      return;
    }
    submitStatus('approved', { signatureDataUrl: pad.toDataUrl(), signedByName: signedByName.trim() });
  }

  if (signing) {
    return (
      <div className="flex flex-col gap-3 rounded-md border border-sand-line bg-paper p-4">
        <p className="text-xs font-semibold text-ink">
          Sign once to approve — your signature is saved and reused automatically for every report you approve after this.
        </p>
        <SignaturePad ref={padRef} />
        <Field label="Your name" htmlFor="lp-signed-by-name">
          <TextInput id="lp-signed-by-name" value={signedByName} onChange={(e) => setSignedByName(e.target.value)} placeholder="e.g. Ms Indhira Dewi" />
        </Field>
        {error && <p role="alert" className="text-xs font-semibold text-orange-deep">{error}</p>}
        <div className="flex gap-2">
          <Button type="button" variant="primary" onClick={signAndApprove} disabled={saving}>
            {saving ? 'Saving…' : 'Sign & approve'}
          </Button>
          <Button type="button" variant="ghost" onClick={() => padRef.current?.clear()}>
            Clear pad
          </Button>
          <Button type="button" variant="ghost" onClick={() => { setSigning(false); setError(null); }}>
            Cancel
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={toggle} disabled={saving} className="text-xs font-semibold text-teal-deep hover:underline disabled:opacity-50">
        {saving ? 'Saving…' : status === 'approved' ? 'Revert to draft' : 'Approve'}
      </button>
      {error && <span className="text-xs font-semibold text-orange-deep">{error}</span>}
    </div>
  );
}
