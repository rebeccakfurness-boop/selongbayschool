import { NextRequest, NextResponse } from 'next/server';
import { ensureSchema, sql } from '@/lib/db';
import { requireAdmin } from '@/lib/current-staff';
import { updateLearningProfileStatusSchema } from '@/lib/validation';

/** Separate from the content-editing PATCH on /api/admin/learning-profiles/[id] (which any teacher
 * assigned to the class can use) -- approving a report is admin-only, so it gets its own verb and
 * its own gate, same split already used for invoices (status-only PATCH vs content PUT). Reverting
 * to 'draft' clears approved_at/approved_by (and the snapshotted Principal signature below) but
 * deliberately leaves sent_at alone: if the report had already been emailed, that history isn't
 * erased, it's just no longer enough on its own to show the report in the Parent Portal (both the
 * portal query and the PDF route's guardian/student authorization require status='approved' AND
 * sent_at IS NOT NULL together). */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const staff = await requireAdmin();
  const { id: idParam } = await params;
  const id = Number(idParam);
  if (!Number.isInteger(id)) {
    return NextResponse.json({ error: 'Invalid report id.' }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const parsed = updateLearningProfileStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid status.' }, { status: 400 });
  }

  try {
    await ensureSchema();

    // The Principal's electronic signature -- a fresh drawing (first-ever approval by this admin)
    // is saved onto their own account for reuse, so they never have to redraw it for every single
    // report; every approval after that is a one-click action that reuses what's already stored.
    let principalName: string | null = null;
    let principalSignatureDataUrl: string | null = null;
    if (parsed.data.status === 'approved') {
      if (parsed.data.signatureDataUrl && parsed.data.signedByName) {
        principalName = parsed.data.signedByName;
        principalSignatureDataUrl = parsed.data.signatureDataUrl;
        await sql`
          UPDATE admin_users SET signature_data_url = ${principalSignatureDataUrl}, signature_name = ${principalName}
          WHERE id = ${staff.adminUserId}
        `;
      } else {
        const adminRows = (await sql`
          SELECT signature_data_url, COALESCE(signature_name, display_name, email) AS name
          FROM admin_users WHERE id = ${staff.adminUserId}
        `) as unknown as { signature_data_url: string | null; name: string }[];
        const adminRow = adminRows[0];
        if (!adminRow?.signature_data_url) {
          return NextResponse.json(
            { error: 'Draw your signature to approve this report.', code: 'SIGNATURE_REQUIRED' },
            { status: 400 }
          );
        }
        principalName = adminRow.name;
        principalSignatureDataUrl = adminRow.signature_data_url;
      }
    }

    const rows = await sql`
      UPDATE learning_profiles SET
        status = ${parsed.data.status},
        approved_at = CASE WHEN ${parsed.data.status} = 'approved' THEN now() ELSE NULL END,
        approved_by = CASE WHEN ${parsed.data.status} = 'approved' THEN ${staff.adminUserId}::bigint ELSE NULL END,
        principal_name = ${principalName},
        principal_signature_data_url = ${principalSignatureDataUrl}
      WHERE id = ${id}
      RETURNING id
    `;
    if (rows.length === 0) {
      return NextResponse.json({ error: 'Report not found.' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[api/admin/learning-profiles/:id/status] failed to update', err);
    // Admin-only internal route, so it's fine to return the real error rather than a generic
    // message — see /api/learning-profiles/:id/pdf.ts for the precedent (this is what let a past
    // schema/rendering bug get diagnosed without database or log access).
    return NextResponse.json({ error: `Could not update report status: ${err instanceof Error ? err.message : String(err)}` }, { status: 500 });
  }
}
