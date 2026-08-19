import { readFileSync } from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

const CAPABILITIES: { code: string; name: string; category: string }[] = [
  { code: "CNC_MILL_3AX", name: "Fresado CNC 3 ejes", category: "MAQUINADO" },
  { code: "CNC_MILL_5AX", name: "Fresado CNC 5 ejes", category: "MAQUINADO" },
  { code: "CNC_TURN", name: "Torneado CNC", category: "MAQUINADO" },
  { code: "CNC_SWISS", name: "Torno suizo / barra guiada", category: "MAQUINADO" },
  { code: "EDM_WIRE", name: "Electroerosión de hilo", category: "MAQUINADO" },
  { code: "EDM_SINK", name: "Electroerosión por penetración", category: "MAQUINADO" },
  { code: "GRINDING", name: "Rectificado de precisión", category: "MAQUINADO" },
  { code: "WELD_TIG", name: "Soldadura TIG / GTAW", category: "SOLDADURA" },
  { code: "WELD_MIG", name: "Soldadura MIG / GMAW", category: "SOLDADURA" },
  { code: "WELD_STICK", name: "Soldadura SMAW (electrodo)", category: "SOLDADURA" },
  { code: "WELD_ROBOT", name: "Soldadura robotizada", category: "SOLDADURA" },
  { code: "WELD_ALUM", name: "Soldadura de aluminio", category: "SOLDADURA" },
  { code: "WELD_CERT", name: "Soldadura certificada AWS D1.1", category: "SOLDADURA" },
  { code: "AUTO_PLC", name: "Programación PLC / SCADA", category: "AUTOMATIZACION" },
  { code: "AUTO_ROBOT", name: "Integración de robots industriales", category: "AUTOMATIZACION" },
  { code: "AUTO_PANEL", name: "Diseño y armado de tableros eléctricos", category: "AUTOMATIZACION" },
  { code: "AUTO_VISION", name: "Sistemas de visión artificial", category: "AUTOMATIZACION" },
  { code: "AUTO_FIXTURE", name: "Diseño de fixtures y poka-yokes", category: "AUTOMATIZACION" },
  { code: "SHEET_LASER", name: "Corte láser de lámina", category: "LAMINA" },
  { code: "SHEET_PLASMA", name: "Corte por plasma", category: "LAMINA" },
  { code: "SHEET_WATERJET", name: "Corte por chorro de agua", category: "LAMINA" },
  { code: "SHEET_BEND", name: "Doblado / plegado CNC", category: "LAMINA" },
  { code: "SHEET_STAMP", name: "Troquelado y estampado", category: "LAMINA" },
  { code: "STRUCT_WELD", name: "Estructura metálica y racks", category: "LAMINA" },
  { code: "FIN_ANODIZE", name: "Anodizado", category: "ACABADOS" },
  { code: "FIN_POWDER", name: "Pintura en polvo", category: "ACABADOS" },
  { code: "FIN_PLATING", name: "Recubrimiento electrolítico", category: "ACABADOS" },
  { code: "FIN_HEAT", name: "Tratamiento térmico", category: "ACABADOS" },
  { code: "FIN_PASSIV", name: "Pasivado de acero inoxidable", category: "ACABADOS" },
  { code: "QC_CMM", name: "Inspección CMM", category: "METROLOGIA" },
  { code: "QC_SCAN", name: "Escaneo 3D e ingeniería inversa", category: "METROLOGIA" },
  { code: "QC_NDT", name: "Pruebas no destructivas (NDT)", category: "METROLOGIA" },
  { code: "QC_PPAP", name: "PPAP / APQP automotriz", category: "METROLOGIA" },
  { code: "ENG_CAD", name: "Diseño CAD / modelado", category: "DISENO" },
  { code: "ENG_FEA", name: "Análisis por elemento finito (FEA)", category: "DISENO" },
  { code: "ENG_TOOL", name: "Diseño de herramentales y moldes", category: "DISENO" },
  { code: "ASM_MECH", name: "Ensamble mecánico", category: "ENSAMBLE" },
  { code: "ASM_ELEC", name: "Ensamble de arneses y electrónica", category: "ENSAMBLE" },
  { code: "ASM_KIT", name: "Kitting y subensambles", category: "ENSAMBLE" },
];

const CERTIFICATIONS = [
  { code: "ISO9001", name: "ISO 9001:2015", issuingBody: "Organismo certificador acreditado" },
  { code: "IATF16949", name: "IATF 16949:2016", issuingBody: "IATF" },
  { code: "AS9100D", name: "AS9100D (aeroespacial)", issuingBody: "IAQG" },
  { code: "ISO13485", name: "ISO 13485 (dispositivos médicos)", issuingBody: "Organismo acreditado" },
  { code: "ISO14001", name: "ISO 14001 (ambiental)", issuingBody: "Organismo acreditado" },
  { code: "NADCAP", name: "NADCAP", issuingBody: "PRI" },
  { code: "AWS_D1_1", name: "AWS D1.1 (soldadores certificados)", issuingBody: "American Welding Society" },
  { code: "ITAR_REG", name: "Registro ITAR / DDTC", issuingBody: "U.S. Dept. of State" },
  { code: "CTPAT", name: "C-TPAT / OEA", issuingBody: "CBP / SAT" },
];

const MATERIALS = [
  { code: "AL6061", name: "Aluminio 6061", family: "ALUMINIO" },
  { code: "AL7075", name: "Aluminio 7075", family: "ALUMINIO" },
  { code: "A36", name: "Acero A36", family: "ACERO" },
  { code: "1018", name: "Acero 1018", family: "ACERO" },
  { code: "4140", name: "Acero 4140", family: "ACERO" },
  { code: "SS304", name: "Inoxidable 304", family: "INOXIDABLE" },
  { code: "SS316", name: "Inoxidable 316", family: "INOXIDABLE" },
  { code: "TI6AL4V", name: "Titanio Ti-6Al-4V", family: "TITANIO" },
  { code: "BRASS360", name: "Latón 360", family: "COBRE_LATON" },
  { code: "DELRIN", name: "Delrin / POM", family: "PLASTICO" },
  { code: "UHMW", name: "UHMW-PE", family: "PLASTICO" },
  { code: "GREYIRON", name: "Fundición gris", family: "FUNDICION" },
];

async function seedCatalogs() {
  for (const [i, c] of CAPABILITIES.entries()) {
    await prisma.capability.upsert({
      where: { code: c.code },
      update: { name: c.name, category: c.category, sortOrder: i },
      create: { ...c, sortOrder: i },
    });
  }
  for (const c of CERTIFICATIONS) {
    await prisma.certification.upsert({ where: { code: c.code }, update: c, create: c });
  }
  for (const m of MATERIALS) {
    await prisma.material.upsert({ where: { code: m.code }, update: m, create: m });
  }
  console.log(
    `  catálogos: ${CAPABILITIES.length} capacidades, ${CERTIFICATIONS.length} certificaciones, ${MATERIALS.length} materiales`,
  );
}

async function seedNdaTemplate() {
  const body = readFileSync(
    path.join(process.cwd(), "prisma/templates/nda-estandar-v1.md"),
    "utf-8",
  );
  const hash = sha256(body);

  const existing = await prisma.ndaTemplate.findFirst({
    where: { isPlatformDefault: true, version: 1, workshopId: null },
  });

  if (existing) {
    if (existing.contentHash !== hash) {
      // Las plantillas son inmutables: un texto distinto exige version nueva.
      console.log("  aviso: la plantilla estándar v1 cambió en disco; crea una v2 en vez de editarla.");
    }
    return existing;
  }

  const tpl = await prisma.ndaTemplate.create({
    data: {
      name: "NDA estándar del Clúster",
      version: 1,
      workshopId: null,
      bodyMarkdown: body,
      contentHash: hash,
      governingLaw: "los Estados Unidos Mexicanos",
      jurisdiction: "Chihuahua, Chihuahua",
      defaultTermMonths: 36,
      penaltyCents: 50_000_00,
      isPlatformDefault: true,
      isActive: true,
    },
  });
  console.log(`  plantilla NDA estándar v1 (${hash.slice(0, 12)}…)`);
  return tpl;
}

type WorkshopSeed = {
  slug: string;
  legalName: string;
  tradeName: string;
  rfc: string;
  city: string;
  description: string;
  employeeCount: string;
  capabilities: string[];
  certifications: string[];
  status?: string;
  itarRegistered?: boolean;
  user: { firstName: string; lastName: string; email: string; jobTitle: string };
};

const WORKSHOPS: WorkshopSeed[] = [
  {
    slug: "precision-delicias",
    legalName: "Maquinados de Precisión Delicias, S.A. de C.V.",
    tradeName: "Precisión Delicias",
    rfc: "MPD180514QK3",
    city: "Delicias",
    description:
      "Taller de maquinado CNC de alta precisión con 5 ejes y torno suizo. Servimos a la industria aeroespacial y de dispositivos médicos con tolerancias de hasta ±0.005 mm.",
    employeeCount: "PEQUENA_11_50",
    capabilities: ["CNC_MILL_5AX", "CNC_MILL_3AX", "CNC_TURN", "CNC_SWISS", "QC_CMM", "GRINDING"],
    certifications: ["ISO9001", "AS9100D", "ITAR_REG"],
    itarRegistered: true,
    user: {
      firstName: "Rocío",
      lastName: "Bustamante",
      email: "rocio@precisiondelicias.mx",
      jobTitle: "Directora General",
    },
  },
  {
    slug: "soldadura-industrial-juarez",
    legalName: "Soldadura Industrial de Juárez, S. de R.L. de C.V.",
    tradeName: "SIJ Soldadura",
    rfc: "SIJ150922TL8",
    city: "Ciudad Juárez",
    description:
      "Especialistas en soldadura certificada AWS D1.1, estructura pesada, racks y skids. Celdas de soldadura robotizada y capacidad de aluminio y acero inoxidable.",
    employeeCount: "MEDIANA_51_250",
    capabilities: ["WELD_TIG", "WELD_MIG", "WELD_ROBOT", "WELD_ALUM", "WELD_CERT", "STRUCT_WELD", "QC_NDT"],
    certifications: ["ISO9001", "AWS_D1_1", "CTPAT"],
    user: {
      firstName: "Gerardo",
      lastName: "Villalobos",
      email: "gerardo@sijsoldadura.mx",
      jobTitle: "Gerente de Operaciones",
    },
  },
  {
    slug: "automatizacion-sierra",
    legalName: "Automatización Sierra Madre, S.A. de C.V.",
    tradeName: "Sierra Automation",
    rfc: "ASM200310RB4",
    city: "Chihuahua",
    description:
      "Integramos celdas automatizadas llave en mano: PLC, robótica FANUC y KUKA, visión artificial y tableros de control bajo norma NFPA 79.",
    employeeCount: "PEQUENA_11_50",
    capabilities: ["AUTO_PLC", "AUTO_ROBOT", "AUTO_PANEL", "AUTO_VISION", "AUTO_FIXTURE", "ENG_CAD"],
    certifications: ["ISO9001"],
    user: {
      firstName: "Ana Karen",
      lastName: "Terrazas",
      email: "akterrazas@sierraautomation.mx",
      jobTitle: "Directora de Ingeniería",
    },
  },
  {
    slug: "laminados-cuauhtemoc",
    legalName: "Laminados y Estructuras Cuauhtémoc, S.A. de C.V.",
    tradeName: "Laminados Cuauhtémoc",
    rfc: "LEC120705HN1",
    city: "Cuauhtémoc",
    description:
      "Corte láser de fibra hasta 25 mm, doblado CNC de 4 m y pintura en polvo. Volúmenes de prototipo a serie media.",
    employeeCount: "PEQUENA_11_50",
    capabilities: ["SHEET_LASER", "SHEET_BEND", "SHEET_PLASMA", "SHEET_STAMP", "FIN_POWDER", "STRUCT_WELD"],
    certifications: ["ISO9001", "ISO14001"],
    user: {
      firstName: "Marco",
      lastName: "Escárcega",
      email: "marco@laminadoscuauhtemoc.mx",
      jobTitle: "Socio Director",
    },
  },
  {
    slug: "herramentales-parral",
    legalName: "Herramentales y Moldes de Parral, S.A. de C.V.",
    tradeName: "Herramentales Parral",
    rfc: "HMP090218AC7",
    city: "Hidalgo del Parral",
    description:
      "Diseño y fabricación de herramentales, moldes de inyección y dados de estampado. Electroerosión de hilo y penetración con acabado espejo.",
    employeeCount: "PEQUENA_11_50",
    capabilities: ["ENG_TOOL", "EDM_WIRE", "EDM_SINK", "CNC_MILL_3AX", "GRINDING", "ENG_CAD"],
    certifications: ["ISO9001", "IATF16949"],
    user: {
      firstName: "Jesús",
      lastName: "Portillo",
      email: "jportillo@herramentalesparral.mx",
      jobTitle: "Gerente Técnico",
    },
  },
  {
    slug: "acabados-del-norte",
    legalName: "Acabados Metálicos del Norte, S.A. de C.V.",
    tradeName: "Acabados del Norte",
    rfc: "AMN170830JX2",
    city: "Chihuahua",
    description:
      "Anodizado tipo II y III, pasivado de inoxidable, tratamiento térmico y recubrimientos electrolíticos con control de proceso documentado.",
    employeeCount: "PEQUENA_11_50",
    capabilities: ["FIN_ANODIZE", "FIN_PASSIV", "FIN_HEAT", "FIN_PLATING", "FIN_POWDER"],
    certifications: ["ISO9001", "NADCAP"],
    user: {
      firstName: "Liliana",
      lastName: "Chávez",
      email: "lchavez@acabadosdelnorte.mx",
      jobTitle: "Gerente de Calidad",
    },
  },
  {
    slug: "metrologia-avanzada-chihuahua",
    legalName: "Metrología Avanzada de Chihuahua, S.C.",
    tradeName: "MetroChih",
    rfc: "MAC210607PE9",
    city: "Chihuahua",
    description:
      "Laboratorio de metrología dimensional: CMM Zeiss, escaneo 3D azul, PPAP completo y estudios R&R para la cadena automotriz.",
    employeeCount: "MICRO_1_10",
    capabilities: ["QC_CMM", "QC_SCAN", "QC_PPAP", "QC_NDT"],
    certifications: ["ISO9001", "IATF16949"],
    user: {
      firstName: "Óscar",
      lastName: "Domínguez",
      email: "odominguez@metrochih.mx",
      jobTitle: "Director Técnico",
    },
  },
  {
    slug: "ensambles-camargo",
    legalName: "Ensambles Industriales Camargo, S. de R.L.",
    tradeName: "Ensambles Camargo",
    rfc: "EIC220119WD5",
    city: "Camargo",
    description:
      "Subensambles mecánicos, arneses eléctricos y kitting. Área limpia clase 100k para componentes médicos.",
    employeeCount: "MEDIANA_51_250",
    capabilities: ["ASM_MECH", "ASM_ELEC", "ASM_KIT", "AUTO_PANEL"],
    certifications: ["ISO9001", "ISO13485"],
    status: "PENDING",
    user: {
      firstName: "Brenda",
      lastName: "Ramírez",
      email: "bramirez@ensamblescamargo.mx",
      jobTitle: "Gerente General",
    },
  },
];

const DEMO_PASSWORD = "Cluster2026!";

async function seedWorkshops() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);
  const caps = await prisma.capability.findMany();
  const certs = await prisma.certification.findMany();
  const capByCode = new Map(caps.map((c) => [c.code, c.id]));
  const certByCode = new Map(certs.map((c) => [c.code, c.id]));

  for (const w of WORKSHOPS) {
    const workshop = await prisma.workshop.upsert({
      where: { slug: w.slug },
      update: {},
      create: {
        slug: w.slug,
        legalName: w.legalName,
        tradeName: w.tradeName,
        rfc: w.rfc,
        description: w.description,
        city: w.city,
        state: "Chihuahua",
        employeeCount: w.employeeCount,
        contactEmail: w.user.email,
        phone: "+52 614 000 0000",
        status: w.status ?? "VERIFIED",
        verifiedAt: (w.status ?? "VERIFIED") === "VERIFIED" ? new Date() : null,
        acceptsNdaWork: true,
        exportControlAware: Boolean(w.itarRegistered),
        itarRegistered: Boolean(w.itarRegistered),
        avgLeadTimeDays: 14,
        capabilities: {
          create: w.capabilities
            .filter((code) => capByCode.has(code))
            .map((code, idx) => ({ capabilityId: capByCode.get(code)!, isPrimary: idx === 0 })),
        },
        certifications: {
          create: w.certifications
            .filter((code) => certByCode.has(code))
            .map((code) => ({ certificationId: certByCode.get(code)!, verifiedAt: new Date() })),
        },
      },
    });

    await prisma.user.upsert({
      where: { email: w.user.email },
      update: {},
      create: {
        email: w.user.email,
        passwordHash,
        firstName: w.user.firstName,
        lastName: w.user.lastName,
        jobTitle: w.user.jobTitle,
        role: "OWNER",
        canSignLegal: true,
        emailVerifiedAt: new Date(),
        workshopId: workshop.id,
      },
    });
  }

  await prisma.user.upsert({
    where: { email: "admin@clusterchihuahua.mx" },
    update: {},
    create: {
      email: "admin@clusterchihuahua.mx",
      passwordHash,
      firstName: "Coordinación",
      lastName: "del Clúster",
      jobTitle: "Administración de la plataforma",
      role: "ADMIN",
      isPlatformAdmin: true,
      emailVerifiedAt: new Date(),
    },
  });

  console.log(`  ${WORKSHOPS.length} talleres + 1 administrador (contraseña: ${DEMO_PASSWORD})`);
}

function daysFromNow(n: number) {
  return new Date(Date.now() + n * 86_400_000);
}

async function seedRfqs() {
  if ((await prisma.rfq.count()) > 0) {
    console.log("  solicitudes: ya existían, se omiten");
    return;
  }

  const tpl = await prisma.ndaTemplate.findFirstOrThrow({ where: { isPlatformDefault: true } });
  const bySlug = async (slug: string) =>
    prisma.workshop.findUniqueOrThrow({ where: { slug }, include: { users: true } });

  const sierra = await bySlug("automatizacion-sierra");
  const parral = await bySlug("herramentales-parral");
  const precision = await bySlug("precision-delicias");
  const sij = await bySlug("soldadura-industrial-juarez");
  const laminados = await bySlug("laminados-cuauhtemoc");
  const metro = await bySlug("metrologia-avanzada-chihuahua");
  const capByCode = new Map((await prisma.capability.findMany()).map((c) => [c.code, c.id]));

  // 1) Licitación abierta CON NDA y control de exportación (caso central del clúster)
  const t1 = await prisma.rfq.create({
    data: {
      folio: "LIC-2026-0001",
      kind: "TENDER",
      visibility: "PUBLIC",
      status: "PUBLISHED",
      buyerWorkshopId: sierra.id,
      createdById: sierra.users[0].id,
      title: "Maquinado de 240 soportes estructurales para celda robotizada",
      publicSummary:
        "Requerimos maquinado CNC de 240 soportes en aluminio 6061-T6, tolerancia general ±0.05 mm y dos barrenos de posición a ±0.02 mm. Volumen en dos entregas parciales. Se entregarán planos y modelos STEP tras la firma del NDA. El cliente final pertenece al sector aeroespacial.",
      privateDetails:
        "Pieza SM-4471 rev. C del programa de celda de ensamble para cliente aeroespacial en El Paso, TX.\n\nDetalle: 240 pzas de soporte en Al 6061-T6, placa de 25.4 mm. Fresado 3 ejes con dos setups. Barrenos H7 Ø12 con posición real ±0.02 mm respecto a datum B. Anodizado tipo II claro posterior (puede subcontratarse con autorización previa).\n\nEntrega parcial: 120 pzas a 30 días, 120 pzas a 55 días. Se requiere reporte dimensional CMM del 10% con datos crudos.\n\nRestricción: el cliente final es proveedor Tier 2 de defensa; los planos son technical data bajo ITAR. No pueden compartirse con personal que no sea empleado directo del taller participante.",
      processType: "Fresado CNC 3 ejes",
      quantity: 240,
      unit: "pza",
      currency: "MXN",
      deliveryCity: "Chihuahua",
      incoterm: "DAP",
      publishedAt: daysFromNow(-4),
      closesAt: daysFromNow(9),
      questionsCloseAt: daysFromNow(5),
      requiredDeliveryAt: daysFromNow(55),
      evaluationCriteria: JSON.stringify([
        { criterio: "Precio total", peso: 40 },
        { criterio: "Tiempo de entrega", peso: 25 },
        { criterio: "Capacidad dimensional demostrada (CMM)", peso: 25 },
        { criterio: "Certificaciones vigentes", peso: 10 },
      ]),
      requiresNda: true,
      ndaTemplateId: tpl.id,
      ndaTermMonths: 60,
      ndaExtraClauses:
        "La Parte Receptora se obliga a no exhibir los planos fuera de sus instalaciones ni almacenarlos en servicios de nube pública. El personal que acceda a la información deberá ser empleado directo de la Parte Receptora.",
      exportControlRegime: "ITAR",
      exportControlNotes:
        "Los planos del ensamble corresponden a un programa sujeto a ITAR. Solo podrán participar talleres que declaren conocer el régimen y que no transfieran los datos técnicos a terceros.",
      capabilities: {
        create: ["CNC_MILL_3AX", "QC_CMM", "FIN_ANODIZE"]
          .filter((c) => capByCode.has(c))
          .map((c) => ({ capabilityId: capByCode.get(c)! })),
      },
      items: {
        create: [
          {
            lineNumber: 1,
            partNumber: "SM-4471-C",
            description: "Soporte estructural maquinado, Al 6061-T6",
            quantity: 240,
            unit: "pza",
            material: "Aluminio 6061-T6",
            process: "Fresado CNC 3 ejes",
            toleranceMm: 0.05,
            finish: "Anodizado tipo II claro",
            isConfidential: true,
          },
          {
            lineNumber: 2,
            description: "Reporte dimensional CMM (muestreo 10%)",
            quantity: 24,
            unit: "reporte",
            process: "Inspección CMM",
            isConfidential: false,
          },
        ],
      },
    },
  });

  // El taller de precisión ya firmó el NDA: deja el flujo completo visible en la demo.
  const rendered = tpl.bodyMarkdown
    .split("{{PARTE_REVELADORA}}").join(sierra.legalName)
    .split("{{PARTE_RECEPTORA}}").join(precision.legalName)
    .split("{{FOLIO}}").join(t1.folio);
  const acceptedAt = daysFromNow(-2);
  await prisma.ndaAcceptance.create({
    data: {
      rfqId: t1.id,
      workshopId: precision.id,
      userId: precision.users[0].id,
      templateId: tpl.id,
      signerName: `${precision.users[0].firstName} ${precision.users[0].lastName}`,
      signerTitle: precision.users[0].jobTitle ?? "Representante legal",
      signerEmail: precision.users[0].email,
      workshopLegalName: precision.legalName,
      workshopRfc: precision.rfc,
      renderedText: rendered,
      documentHash: sha256(rendered),
      method: "CLICKWRAP",
      acceptedAt,
      expiresAt: new Date(acceptedAt.getTime() + 60 * 30 * 86_400_000),
      ipAddress: "189.203.44.17",
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
      evidenceHash: sha256(`${sha256(rendered)}|${acceptedAt.toISOString()}|${precision.id}`),
      events: {
        create: ["TERMS_DISPLAYED", "SCROLLED_TO_END", "IDENTITY_CONFIRMED", "CHECKBOX_CHECKED", "SUBMITTED"].map(
          (type) => ({ type, ipAddress: "189.203.44.17", createdAt: acceptedAt }),
        ),
      },
    },
  });

  // 2) Licitación abierta SIN NDA
  await prisma.rfq.create({
    data: {
      folio: "LIC-2026-0002",
      kind: "TENDER",
      visibility: "PUBLIC",
      status: "PUBLISHED",
      buyerWorkshopId: laminados.id,
      createdById: laminados.users[0].id,
      title: "Fabricación de 40 racks de almacenaje en acero A36",
      publicSummary:
        "Estructura soldada de 2.4 m de alto, perfil PTR 2x2 cal. 11, con pintura en polvo negra. Planos disponibles sin restricción. Requiere soldadura conforme a AWS D1.1 y entrega en Cuauhtémoc.",
      privateDetails:
        "Se anexa despiece completo. Se aceptan propuestas con material puesto por el proveedor o suministrado por nosotros (indicar ambas opciones).",
      processType: "Soldadura estructural",
      quantity: 40,
      unit: "pza",
      deliveryCity: "Cuauhtémoc",
      incoterm: "DAP",
      publishedAt: daysFromNow(-8),
      closesAt: daysFromNow(4),
      questionsCloseAt: daysFromNow(2),
      requiresNda: false,
      exportControlRegime: "NONE",
      evaluationCriteria: JSON.stringify([
        { criterio: "Precio total", peso: 60 },
        { criterio: "Tiempo de entrega", peso: 30 },
        { criterio: "Certificación de soldadores", peso: 10 },
      ]),
      capabilities: {
        create: ["STRUCT_WELD", "WELD_MIG", "FIN_POWDER"]
          .filter((c) => capByCode.has(c))
          .map((c) => ({ capabilityId: capByCode.get(c)! })),
      },
      items: {
        create: [
          {
            lineNumber: 1,
            partNumber: "RK-240",
            description: "Rack de almacenaje soldado 2.4 m, PTR 2x2 cal. 11",
            quantity: 40,
            unit: "pza",
            material: "Acero A36",
            process: "Soldadura MIG + pintura en polvo",
            isConfidential: false,
          },
        ],
      },
    },
  });

  // 3) Licitación por invitación, con NDA
  const t3 = await prisma.rfq.create({
    data: {
      folio: "LIC-2026-0003",
      kind: "TENDER",
      visibility: "INVITE_ONLY",
      status: "PUBLISHED",
      buyerWorkshopId: parral.id,
      createdById: parral.users[0].id,
      title: "Electrodos de grafito para molde de inyección — programa confidencial",
      publicSummary:
        "Fabricación de 18 electrodos de grafito para molde de inyección de cliente automotriz. Geometría bajo NDA. Se invita a talleres con experiencia comprobable en maquinado de grafito.",
      privateDetails:
        "Molde 4 cavidades para componente de interior automotriz, cliente IATF. Se entregarán modelos nativos y hojas de erosión. Grafito ISO-63 suministrado por nosotros.",
      processType: "Maquinado de grafito",
      quantity: 18,
      unit: "pza",
      deliveryCity: "Hidalgo del Parral",
      publishedAt: daysFromNow(-3),
      closesAt: daysFromNow(11),
      requiresNda: true,
      ndaTemplateId: tpl.id,
      ndaTermMonths: 36,
      exportControlRegime: "NONE",
      items: {
        create: [
          {
            lineNumber: 1,
            description: "Electrodo de grafito, geometría según modelo (confidencial)",
            quantity: 18,
            unit: "pza",
            material: "Grafito ISO-63",
            process: "Fresado alta velocidad",
            toleranceMm: 0.01,
            isConfidential: true,
          },
        ],
      },
      invitations: {
        create: [
          { workshopId: precision.id, invitedById: parral.users[0].id, status: "PENDING" },
          { workshopId: metro.id, invitedById: parral.users[0].id, status: "PENDING" },
        ],
      },
    },
  });

  // 4) Solicitud directa taller -> taller, con NDA
  await prisma.rfq.create({
    data: {
      folio: "RFQ-2026-0007",
      kind: "DIRECT",
      visibility: "PRIVATE",
      status: "PUBLISHED",
      buyerWorkshopId: precision.id,
      createdById: precision.users[0].id,
      title: "Anodizado tipo III duro para lote de 320 bujes",
      publicSummary:
        "Necesitamos anodizado duro tipo III, espesor 50 µm, sellado, sobre bujes de aluminio 7075. Lote de 320 piezas, entrega en Delicias.",
      privateDetails:
        "Piezas del programa de un cliente de dispositivos médicos. Se requiere certificado de proceso por lote y control de espesor en 5 puntos. No se permite mezclar el lote con otros clientes en la misma tina.",
      processType: "Anodizado tipo III",
      quantity: 320,
      unit: "pza",
      deliveryCity: "Delicias",
      publishedAt: daysFromNow(-1),
      closesAt: daysFromNow(6),
      requiresNda: true,
      ndaTemplateId: tpl.id,
      ndaTermMonths: 24,
      exportControlRegime: "NONE",
      items: {
        create: [
          {
            lineNumber: 1,
            partNumber: "BJ-7075-12",
            description: "Anodizado tipo III (50 µm) sobre buje Al 7075",
            quantity: 320,
            unit: "pza",
            material: "Aluminio 7075",
            process: "Anodizado duro + sellado",
            isConfidential: true,
          },
        ],
      },
      invitations: {
        create: [
          {
            workshopId: (await bySlug("acabados-del-norte")).id,
            invitedById: precision.users[0].id,
            status: "PENDING",
            message: "Nos urge cotización para este lote, ¿tienen capacidad esta semana?",
          },
        ],
      },
    },
  });

  // 5) Solicitud directa SIN NDA, ya cotizada
  const r5 = await prisma.rfq.create({
    data: {
      folio: "RFQ-2026-0008",
      kind: "DIRECT",
      visibility: "PRIVATE",
      status: "PUBLISHED",
      buyerWorkshopId: sij.id,
      createdById: sij.users[0].id,
      title: "Corte láser de 600 placas base 300x200x6 mm",
      publicSummary:
        "Corte láser de placa de acero A36 de 6 mm, 600 piezas de 300x200 mm con 4 barrenos Ø10. Sin acabado. Entrega en Ciudad Juárez.",
      processType: "Corte láser",
      quantity: 600,
      unit: "pza",
      deliveryCity: "Ciudad Juárez",
      publishedAt: daysFromNow(-6),
      closesAt: daysFromNow(3),
      requiresNda: false,
      exportControlRegime: "NONE",
      items: {
        create: [
          {
            lineNumber: 1,
            partNumber: "PB-300200",
            description: "Placa base 300x200x6 mm con 4 barrenos Ø10",
            quantity: 600,
            unit: "pza",
            material: "Acero A36",
            process: "Corte láser",
          },
        ],
      },
      invitations: {
        create: [
          { workshopId: laminados.id, invitedById: sij.users[0].id, status: "QUOTED" },
        ],
      },
    },
  });

  const r5Item = await prisma.rfqItem.findFirstOrThrow({ where: { rfqId: r5.id } });
  await prisma.quote.create({
    data: {
      folio: "COT-2026-0031",
      rfqId: r5.id,
      workshopId: laminados.id,
      createdById: laminados.users[0].id,
      status: "SUBMITTED",
      totalCents: 187_200_00,
      currency: "MXN",
      leadTimeDays: 12,
      validUntil: daysFromNow(30),
      paymentTerms: "50% anticipo, 50% contra entrega",
      incoterm: "DAP",
      notes: "Precio incluye material. Entrega en 2 parcialidades de 300 pzas.",
      submittedAt: daysFromNow(-4),
      items: {
        create: [{ rfqItemId: r5Item.id, unitPriceCents: 312_00, quantity: 600, leadTimeDays: 12 }],
      },
    },
  });

  await prisma.rfqQuestion.create({
    data: {
      rfqId: t1.id,
      askedByWorkshopId: precision.id,
      question: "¿El anodizado tipo II corre por cuenta del proveedor o lo maneja el comprador?",
      answer:
        "Corre por cuenta del proveedor, pero puede subcontratarse con autorización previa por escrito y bajo el mismo NDA.",
      answeredAt: daysFromNow(-1),
      isPublic: true,
    },
  });

  console.log("  4 licitaciones/solicitudes, 1 NDA firmado, 1 cotización, 1 pregunta pública");
  return { t1, t3 };
}

async function main() {
  console.log("Sembrando base de datos del Clúster de Manufactura de Chihuahua…");
  await seedCatalogs();
  await seedNdaTemplate();
  await seedWorkshops();
  await seedRfqs();
  console.log("Listo.\n");
  console.log("  Accesos de demostración (contraseña para todos: Cluster2026!)");
  console.log("    rocio@precisiondelicias.mx      Precisión Delicias (ya firmó un NDA)");
  console.log("    akterrazas@sierraautomation.mx  Sierra Automation (publicó LIC-2026-0001)");
  console.log("    lchavez@acabadosdelnorte.mx     Acabados del Norte (invitado con NDA pendiente)");
  console.log("    admin@clusterchihuahua.mx       Administración del clúster");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
