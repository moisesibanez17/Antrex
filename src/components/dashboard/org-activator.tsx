'use client';

import { useOrganizationList } from '@clerk/nextjs';
import { useEffect, useState } from 'react';
import { Building2 } from 'lucide-react';

export function OrgActivator() {
  const { userMemberships, setActive, isLoaded } = useOrganizationList({
    userMemberships: { infinite: true },
  });
  const [activating, setActivating] = useState(false);

  const orgs = userMemberships?.data ?? [];

  async function activate(orgId: string) {
    if (!setActive) return;
    setActivating(true);
    await setActive({ organization: orgId });
    window.location.href = '/dashboard';
  }

  // Auto-activate if there's exactly one org
  useEffect(() => {
    if (!isLoaded || !setActive) return;
    if (orgs.length === 1) {
      activate(orgs[0].organization.id);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, orgs.length]);

  if (!isLoaded) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh]">
        <div className="animate-spin h-6 w-6 border-2 border-indigo-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (orgs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] bg-white border border-dashed border-slate-200 rounded-2xl p-12 text-center max-w-xl mx-auto mt-12 shadow-sm">
        <Building2 className="h-12 w-12 text-indigo-600 mb-4 stroke-[1.5] animate-pulse" />
        <h2 className="text-xl font-bold text-slate-800">Crea tu primera Organización</h2>
        <p className="text-slate-500 mt-2 text-sm">
          Usa el menú superior para crear una organización y comenzar.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] max-w-md mx-auto mt-12 gap-4">
      <Building2 className="h-12 w-12 text-indigo-600 stroke-[1.5]" />
      <h2 className="text-xl font-bold text-slate-800">Selecciona tu negocio</h2>
      {activating ? (
        <div className="animate-spin h-6 w-6 border-2 border-indigo-600 border-t-transparent rounded-full mt-2" />
      ) : (
        <div className="w-full space-y-2 mt-2">
          {orgs.map((m) => (
            <button
              key={m.organization.id}
              onClick={() => activate(m.organization.id)}
              className="w-full flex items-center gap-3 bg-white border border-gray-200 rounded-xl px-4 py-3 hover:border-indigo-400 hover:shadow-sm transition text-left"
            >
              <div className="h-9 w-9 rounded-lg bg-indigo-100 flex items-center justify-center font-bold text-indigo-600 text-sm shrink-0">
                {m.organization.name[0].toUpperCase()}
              </div>
              <div>
                <p className="font-semibold text-sm text-gray-900">{m.organization.name}</p>
                <p className="text-xs text-gray-400 capitalize">{m.role.replace('org:', '')}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
