"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import {
  createSession,
  destroySession,
  hashPassword,
  requireUser,
  verifyPassword,
} from "@/lib/auth";
import { audit } from "@/lib/audit";
import { loginSchema, registerSchema, workshopSchema } from "@/lib/validation";
import { slugify } from "@/lib/format";

export type ActionState = { error?: string; fieldErrors?: Record<string, string> };

function zodErrors(issues: { path: PropertyKey[]; message: string }[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "_");
    out[key] ??= issue.message;
  }
  return out;
}

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { fieldErrors: zodErrors(parsed.error.issues) };

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  // Mensaje genérico a propósito: no revela si el correo existe.
  const invalid = { error: "Correo o contraseña incorrectos." };
  if (!user || !user.isActive) return invalid;
  if (!(await verifyPassword(parsed.data.password, user.passwordHash))) return invalid;

  await createSession(user.id);
  await audit({
    actorUserId: user.id,
    actorWorkshopId: user.workshopId,
    action: "auth.login",
    entityType: "User",
    entityId: user.id,
  });

  redirect(user.workshopId ? "/panel" : "/registro/taller");
}

export async function registerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = registerSchema.safeParse({
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    email: formData.get("email"),
    password: formData.get("password"),
    jobTitle: formData.get("jobTitle"),
    phone: formData.get("phone"),
  });
  if (!parsed.success) return { fieldErrors: zodErrors(parsed.error.issues) };

  const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (existing) return { fieldErrors: { email: "Ya existe una cuenta con este correo." } };

  const user = await prisma.user.create({
    data: {
      email: parsed.data.email,
      passwordHash: await hashPassword(parsed.data.password),
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      jobTitle: parsed.data.jobTitle || null,
      phone: parsed.data.phone || null,
      role: "OWNER",
    },
  });

  await createSession(user.id);
  await audit({
    actorUserId: user.id,
    action: "auth.register",
    entityType: "User",
    entityId: user.id,
  });
  redirect("/registro/taller");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/ingresar");
}

export async function createWorkshopAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (user.workshopId) redirect("/panel");

  const parsed = workshopSchema.safeParse({
    legalName: formData.get("legalName"),
    tradeName: formData.get("tradeName"),
    rfc: formData.get("rfc"),
    description: formData.get("description"),
    city: formData.get("city"),
    state: formData.get("state") || "Chihuahua",
    address: formData.get("address"),
    postalCode: formData.get("postalCode"),
    website: formData.get("website"),
    phone: formData.get("phone"),
    contactEmail: formData.get("contactEmail"),
    foundedYear: formData.get("foundedYear") || undefined,
    employeeCount: formData.get("employeeCount"),
    capabilityIds: formData.getAll("capabilityIds").map(String),
    certificationIds: formData.getAll("certificationIds").map(String),
    acceptsNdaWork: formData.get("acceptsNdaWork") === "on",
    exportControlAware: formData.get("exportControlAware") === "on",
  });
  if (!parsed.success) return { fieldErrors: zodErrors(parsed.error.issues) };
  const d = parsed.data;

  if (d.capabilityIds.length === 0) {
    return { fieldErrors: { capabilityIds: "Selecciona al menos una capacidad." } };
  }
  if (d.rfc) {
    const dup = await prisma.workshop.findUnique({ where: { rfc: d.rfc } });
    if (dup) return { fieldErrors: { rfc: "Ya hay un taller registrado con este RFC." } };
  }

  let slug = slugify(d.tradeName);
  for (let i = 2; await prisma.workshop.findUnique({ where: { slug } }); i++) {
    slug = `${slugify(d.tradeName)}-${i}`;
  }

  const workshop = await prisma.workshop.create({
    data: {
      slug,
      legalName: d.legalName,
      tradeName: d.tradeName,
      rfc: d.rfc || null,
      description: d.description || null,
      city: d.city,
      state: d.state || "Chihuahua",
      address: d.address || null,
      postalCode: d.postalCode || null,
      website: d.website || null,
      phone: d.phone || null,
      contactEmail: d.contactEmail || null,
      foundedYear: typeof d.foundedYear === "number" ? d.foundedYear : null,
      employeeCount: d.employeeCount || null,
      acceptsNdaWork: d.acceptsNdaWork,
      exportControlAware: d.exportControlAware,
      status: "PENDING",
      capabilities: { create: d.capabilityIds.map((id) => ({ capabilityId: id })) },
      certifications: { create: d.certificationIds.map((id) => ({ certificationId: id })) },
    },
  });

  await prisma.user.update({
    where: { id: user.id },
    data: { workshopId: workshop.id, role: "OWNER", canSignLegal: true },
  });

  // La sesión guarda el workshopId en el token: se reemite tras asociar el taller.
  await createSession(user.id);

  await audit({
    actorUserId: user.id,
    actorWorkshopId: workshop.id,
    action: "workshop.created",
    entityType: "Workshop",
    entityId: workshop.id,
    metadata: { slug, legalName: d.legalName },
  });

  revalidatePath("/talleres");
  redirect("/panel");
}
