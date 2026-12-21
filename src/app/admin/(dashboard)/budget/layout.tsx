import { cookies } from 'next/headers';
import { getIronSession } from 'iron-session';
import type { ReactNode } from 'react';
import { requireSuperAdmin } from '@/lib/current-staff';
import { getSessionOptions, type AdminSessionData } from '@/lib/auth';
import BudgetPasswordGate from '@/components/admin/BudgetPasswordGate';

export const dynamic = 'force-dynamic';

/** Every /admin/budget/* page needs a normal admin login, the super-admin tier specifically
 * (requireSuperAdmin — a teacher account is rejected same as anywhere else admin-only, and a
 * regular admin account, e.g. the School Principal's own login, is sent away before it even sees
 * the gate below), AND the separate budget password on top of that. */
export default async function BudgetLayout({ children }: { children: ReactNode }) {
  await requireSuperAdmin();
  const session = await getIronSession<AdminSessionData>(await cookies(), await getSessionOptions());

  if (!session.budgetUnlocked) {
    return <BudgetPasswordGate />;
  }

  return <>{children}</>;
}
