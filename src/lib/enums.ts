/**
 * Los campos "enum" del esquema son String porque SQLite no soporta enums
 * nativos. Aqui viven los valores validos y sus etiquetas en espanol; al migrar
 * a Postgres estos mismos valores pueden convertirse en enums nativos o en
 * constraints CHECK sin tocar la aplicacion.
 */

export const USER_ROLES = ["OWNER", "ADMIN", "MEMBER"] as const;
export type UserRole = (typeof USER_ROLES)[number];
export const USER_ROLE_LABEL: Record<UserRole, string> = {
  OWNER: "Propietario",
  ADMIN: "Administrador",
  MEMBER: "Miembro",
};

export const WORKSHOP_STATUS = ["PENDING", "VERIFIED", "SUSPENDED", "REJECTED"] as const;
export type WorkshopStatus = (typeof WORKSHOP_STATUS)[number];
export const WORKSHOP_STATUS_LABEL: Record<WorkshopStatus, string> = {
  PENDING: "Verificación pendiente",
  VERIFIED: "Verificado",
  SUSPENDED: "Suspendido",
  REJECTED: "Rechazado",
};

export const COMPANY_SIZES = [
  "MICRO_1_10",
  "PEQUENA_11_50",
  "MEDIANA_51_250",
  "GRANDE_250_MAS",
] as const;
export type CompanySize = (typeof COMPANY_SIZES)[number];
export const COMPANY_SIZE_LABEL: Record<CompanySize, string> = {
  MICRO_1_10: "Micro (1-10)",
  PEQUENA_11_50: "Pequeña (11-50)",
  MEDIANA_51_250: "Mediana (51-250)",
  GRANDE_250_MAS: "Grande (250+)",
};

export const CAPABILITY_CATEGORIES = [
  "MAQUINADO",
  "SOLDADURA",
  "AUTOMATIZACION",
  "LAMINA",
  "ACABADOS",
  "METROLOGIA",
  "DISENO",
  "ENSAMBLE",
  "OTRO",
] as const;
export type CapabilityCategory = (typeof CAPABILITY_CATEGORIES)[number];
export const CAPABILITY_CATEGORY_LABEL: Record<CapabilityCategory, string> = {
  MAQUINADO: "Maquinado CNC",
  SOLDADURA: "Soldadura",
  AUTOMATIZACION: "Automatización",
  LAMINA: "Lámina y estructura",
  ACABADOS: "Acabados y tratamientos",
  METROLOGIA: "Metrología e inspección",
  DISENO: "Diseño e ingeniería",
  ENSAMBLE: "Ensamble",
  OTRO: "Otros procesos",
};

export const RFQ_KINDS = ["DIRECT", "TENDER"] as const;
export type RfqKind = (typeof RFQ_KINDS)[number];
export const RFQ_KIND_LABEL: Record<RfqKind, string> = {
  DIRECT: "Solicitud directa",
  TENDER: "Licitación",
};

export const RFQ_VISIBILITY = ["PRIVATE", "PUBLIC", "INVITE_ONLY"] as const;
export type RfqVisibility = (typeof RFQ_VISIBILITY)[number];
export const RFQ_VISIBILITY_LABEL: Record<RfqVisibility, string> = {
  PRIVATE: "Privada",
  PUBLIC: "Abierta al clúster",
  INVITE_ONLY: "Por invitación",
};

export const RFQ_STATUS = [
  "DRAFT",
  "PUBLISHED",
  "CLOSED",
  "UNDER_REVIEW",
  "AWARDED",
  "CANCELLED",
  "EXPIRED",
] as const;
export type RfqStatus = (typeof RFQ_STATUS)[number];
export const RFQ_STATUS_LABEL: Record<RfqStatus, string> = {
  DRAFT: "Borrador",
  PUBLISHED: "Abierta",
  CLOSED: "Cerrada",
  UNDER_REVIEW: "En evaluación",
  AWARDED: "Adjudicada",
  CANCELLED: "Cancelada",
  EXPIRED: "Vencida",
};

export const QUOTE_STATUS = [
  "DRAFT",
  "SUBMITTED",
  "WITHDRAWN",
  "SHORTLISTED",
  "AWARDED",
  "REJECTED",
] as const;
export type QuoteStatus = (typeof QUOTE_STATUS)[number];
export const QUOTE_STATUS_LABEL: Record<QuoteStatus, string> = {
  DRAFT: "Borrador",
  SUBMITTED: "Enviada",
  WITHDRAWN: "Retirada",
  SHORTLISTED: "Finalista",
  AWARDED: "Adjudicada",
  REJECTED: "No seleccionada",
};

export const INVITATION_STATUS = [
  "PENDING",
  "VIEWED",
  "NDA_REQUIRED",
  "NDA_SIGNED",
  "QUOTED",
  "DECLINED",
  "EXPIRED",
] as const;
export type InvitationStatus = (typeof INVITATION_STATUS)[number];
export const INVITATION_STATUS_LABEL: Record<InvitationStatus, string> = {
  PENDING: "Pendiente",
  VIEWED: "Vista",
  NDA_REQUIRED: "NDA pendiente de firma",
  NDA_SIGNED: "NDA firmado",
  QUOTED: "Cotizada",
  DECLINED: "Declinada",
  EXPIRED: "Vencida",
};

export const CONFIDENTIALITY = ["PUBLIC", "NDA_PROTECTED"] as const;
export type Confidentiality = (typeof CONFIDENTIALITY)[number];
export const CONFIDENTIALITY_LABEL: Record<Confidentiality, string> = {
  PUBLIC: "Público",
  NDA_PROTECTED: "Protegido por NDA",
};

/**
 * Regimen de control de exportacion declarado por el comprador.
 * ITAR/EAR son leyes de EE. UU. que siguen a los datos tecnicos aunque el
 * taller este en Mexico. Ver docs/LEGAL.md, seccion 4.
 */
export const EXPORT_REGIMES = ["NONE", "EAR", "ITAR", "UNKNOWN"] as const;
export type ExportRegime = (typeof EXPORT_REGIMES)[number];
export const EXPORT_REGIME_LABEL: Record<ExportRegime, string> = {
  NONE: "Sin control de exportación",
  EAR: "Sujeto a EAR (uso dual)",
  ITAR: "Sujeto a ITAR (defensa)",
  UNKNOWN: "Por determinar",
};

export const NDA_METHODS = ["CLICKWRAP", "UPLOADED_PDF", "EFIRMA_SAT"] as const;
export type NdaMethod = (typeof NDA_METHODS)[number];
export const NDA_METHOD_LABEL: Record<NdaMethod, string> = {
  CLICKWRAP: "Aceptación electrónica en plataforma",
  UPLOADED_PDF: "Documento firmado cargado",
  EFIRMA_SAT: "e.firma SAT",
};

export const EQUIPMENT_CATEGORIES = [
  "CNC_MILL",
  "CNC_LATHE",
  "EDM",
  "WELDING",
  "PRESS",
  "LASER",
  "CMM",
  "ROBOT",
  "OTRO",
] as const;
export type EquipmentCategory = (typeof EQUIPMENT_CATEGORIES)[number];
export const EQUIPMENT_CATEGORY_LABEL: Record<EquipmentCategory, string> = {
  CNC_MILL: "Centro de maquinado / fresadora CNC",
  CNC_LATHE: "Torno CNC",
  EDM: "Electroerosión",
  WELDING: "Equipo de soldadura",
  PRESS: "Prensa / troquelado",
  LASER: "Corte láser / plasma / waterjet",
  CMM: "Máquina de medición por coordenadas",
  ROBOT: "Robot / celda automatizada",
  OTRO: "Otro equipo",
};

export function labelOf<T extends string>(
  map: Record<T, string>,
  value: string,
  fallback = value,
): string {
  return (map as Record<string, string>)[value] ?? fallback;
}
