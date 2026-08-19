import { z } from "zod";
import {
  CAPABILITY_CATEGORIES,
  COMPANY_SIZES,
  EXPORT_REGIMES,
  RFQ_KINDS,
  RFQ_VISIBILITY,
} from "@/lib/enums";

export const emailSchema = z.string().trim().toLowerCase().email("Correo electrónico inválido");

export const passwordSchema = z
  .string()
  .min(10, "La contraseña debe tener al menos 10 caracteres")
  .max(200);

/** RFC de persona moral (12) o física (13). Opcional en el alta, obligatorio para firmar NDA. */
export const rfcSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/, "RFC inválido");

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Ingresa tu contraseña"),
});

export const registerSchema = z.object({
  firstName: z.string().trim().min(2, "Nombre requerido").max(80),
  lastName: z.string().trim().min(2, "Apellido requerido").max(80),
  email: emailSchema,
  password: passwordSchema,
  jobTitle: z.string().trim().max(120).optional().or(z.literal("")),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
});

export const workshopSchema = z.object({
  legalName: z.string().trim().min(3, "Razón social requerida").max(200),
  tradeName: z.string().trim().min(2, "Nombre comercial requerido").max(120),
  rfc: rfcSchema.optional().or(z.literal("")),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  city: z.string().trim().min(2, "Ciudad requerida").max(80),
  state: z.string().trim().max(80).default("Chihuahua"),
  address: z.string().trim().max(200).optional().or(z.literal("")),
  postalCode: z.string().trim().max(10).optional().or(z.literal("")),
  website: z.string().trim().url("URL inválida").optional().or(z.literal("")),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  contactEmail: emailSchema.optional().or(z.literal("")),
  foundedYear: z.coerce.number().int().min(1900).max(2100).optional().or(z.literal("" as never)),
  employeeCount: z.enum(COMPANY_SIZES).optional().or(z.literal("")),
  capabilityIds: z.array(z.string()).default([]),
  certificationIds: z.array(z.string()).default([]),
  acceptsNdaWork: z.boolean().default(true),
  exportControlAware: z.boolean().default(false),
});

export const rfqItemSchema = z.object({
  description: z.string().trim().min(2, "Describe la partida").max(500),
  quantity: z.coerce.number().int().positive("Cantidad inválida"),
  unit: z.string().trim().max(20).default("pza"),
  partNumber: z.string().trim().max(80).optional().or(z.literal("")),
  material: z.string().trim().max(120).optional().or(z.literal("")),
  process: z.string().trim().max(120).optional().or(z.literal("")),
  toleranceMm: z.coerce.number().positive().optional().or(z.literal("" as never)),
  finish: z.string().trim().max(120).optional().or(z.literal("")),
  isConfidential: z.boolean().default(false),
});

export const rfqSchema = z
  .object({
    kind: z.enum(RFQ_KINDS),
    visibility: z.enum(RFQ_VISIBILITY),
    title: z.string().trim().min(5, "El título es muy corto").max(160),
    publicSummary: z
      .string()
      .trim()
      .min(20, "El resumen público debe explicar el trabajo sin revelar secretos")
      .max(1200),
    privateDetails: z.string().trim().max(8000).optional().or(z.literal("")),
    processType: z.string().trim().max(120).optional().or(z.literal("")),
    quantity: z.coerce.number().int().positive().optional().or(z.literal("" as never)),
    unit: z.string().trim().max(20).default("pza"),
    deliveryCity: z.string().trim().max(80).optional().or(z.literal("")),
    incoterm: z.string().trim().max(20).optional().or(z.literal("")),
    closesAt: z.string().optional().or(z.literal("")),
    requiredDeliveryAt: z.string().optional().or(z.literal("")),
    capabilityIds: z.array(z.string()).default([]),
    invitedWorkshopIds: z.array(z.string()).default([]),
    // --- Bloque NDA ---
    requiresNda: z.boolean().default(false),
    ndaTemplateId: z.string().optional().or(z.literal("")),
    ndaTermMonths: z.coerce.number().int().min(6).max(240).default(36),
    ndaExtraClauses: z.string().trim().max(4000).optional().or(z.literal("")),
    exportControlRegime: z.enum(EXPORT_REGIMES).default("NONE"),
    exportControlNotes: z.string().trim().max(1000).optional().or(z.literal("")),
  })
  .refine((v) => v.kind !== "TENDER" || Boolean(v.closesAt), {
    message: "Una licitación necesita fecha de cierre",
    path: ["closesAt"],
  })
  .refine((v) => v.kind !== "DIRECT" || v.invitedWorkshopIds.length > 0, {
    message: "Selecciona al menos un taller",
    path: ["invitedWorkshopIds"],
  })
  .refine((v) => !v.requiresNda || Boolean(v.ndaTemplateId), {
    message: "Elige la plantilla de NDA que deberán firmar",
    path: ["ndaTemplateId"],
  })
  .refine((v) => v.exportControlRegime === "NONE" || v.requiresNda, {
    message:
      "Un proyecto con control de exportación debe exigir NDA obligatoriamente",
    path: ["requiresNda"],
  });

export const ndaSignSchema = z.object({
  signerName: z.string().trim().min(5, "Nombre completo del firmante").max(160),
  signerTitle: z.string().trim().min(2, "Cargo del firmante").max(120),
  workshopLegalName: z.string().trim().min(3).max(200),
  workshopRfc: rfcSchema.optional().or(z.literal("")),
  scrolledToEnd: z.coerce.boolean().default(false),
  acceptTerms: z.literal("on", { message: "Debes aceptar el convenio para continuar" }),
  confirmAuthority: z.literal("on", {
    message: "Debes confirmar que tienes facultades para obligar a tu empresa",
  }),
});

export const quoteSchema = z.object({
  totalCents: z.coerce.number().int().nonnegative(),
  leadTimeDays: z.coerce.number().int().positive("Tiempo de entrega requerido"),
  validUntil: z.string().optional().or(z.literal("")),
  paymentTerms: z.string().trim().max(200).optional().or(z.literal("")),
  incoterm: z.string().trim().max(20).optional().or(z.literal("")),
  notes: z.string().trim().max(3000).optional().or(z.literal("")),
});

export const capabilityCategorySchema = z.enum(CAPABILITY_CATEGORIES);
