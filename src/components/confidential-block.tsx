import type { ReactNode } from "react";
import { LockIcon } from "@/components/ui";

/** Envoltura visual para todo lo que sólo se ve con NDA firmado. */
export function ConfidentialBlock({
  granted,
  label = "Contenido confidencial",
  isOwner = false,
  children,
}: {
  granted: boolean;
  label?: string;
  isOwner?: boolean;
  children: ReactNode;
}) {
  if (granted) {
    return (
      <div className="rounded-lg border border-steel-300 bg-white">
        <div className="flex items-center gap-2 rounded-t-lg border-b border-steel-200 bg-steel-100 px-4 py-2 text-xs font-medium uppercase tracking-wide text-steel-600">
          <LockIcon className="size-3.5" />
          {label} · {isOwner ? "solo visible para quien firme el NDA" : "acceso registrado a tu nombre"}
        </div>
        <div className="p-4">{children}</div>
      </div>
    );
  }

  return (
    <div className="confidencial-stripe rounded-lg border border-dashed border-amber-400 bg-amber-50/60 px-4 py-8 text-center">
      <LockIcon className="mx-auto size-6 text-amber-600" />
      <p className="mt-2 text-sm font-medium text-amber-900">{label} bajo NDA</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-amber-800">
        Firma el convenio de confidencialidad para ver esta sección.
      </p>
    </div>
  );
}
