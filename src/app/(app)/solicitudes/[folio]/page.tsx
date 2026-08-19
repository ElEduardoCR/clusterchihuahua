import { RfqDetail } from "@/components/rfq-detail";

export async function generateMetadata({ params }: { params: Promise<{ folio: string }> }) {
  const { folio } = await params;
  return { title: `Solicitud ${folio}` };
}

export default async function DirectRfqDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ folio: string }>;
  searchParams: Promise<{ nda?: string; cotizacion?: string }>;
}) {
  const { folio } = await params;
  const sp = await searchParams;
  const banner =
    sp.nda === "firmado"
      ? { tone: "green" as const, text: "NDA firmado. Ya puedes ver el detalle técnico y cotizar." }
      : sp.cotizacion === "enviada"
        ? { tone: "green" as const, text: "Cotización enviada. El comprador fue notificado." }
        : null;

  return <RfqDetail folio={folio} expectedKind="DIRECT" banner={banner} />;
}
