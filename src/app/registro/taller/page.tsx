import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { AuthShell } from "@/components/auth-shell";
import { WorkshopForm } from "./workshop-form";

export const metadata = { title: "Registrar taller" };

export default async function WorkshopRegistrationPage() {
  const user = await requireUser();
  if (user.workshopId) redirect("/panel");

  const [capabilities, certifications] = await Promise.all([
    prisma.capability.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.certification.findMany({ orderBy: { code: "asc" } }),
  ]);

  return (
    <AuthShell
      title="Registrar taller"
      subtitle="Paso 2 de 2: los datos que otros talleres usarán para encontrarte."
    >
      <WorkshopForm capabilities={capabilities} certifications={certifications} />
    </AuthShell>
  );
}
