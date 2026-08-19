import Link from "next/link";
import { Badge, Card, LockIcon } from "@/components/ui";
import { formatDate, timeLeft } from "@/lib/format";
import { RFQ_STATUS_LABEL, type RfqStatus, EXPORT_REGIME_LABEL, type ExportRegime } from "@/lib/enums";

export type RfqCardData = {
  folio: string;
  kind: string;
  title: string;
  publicSummary: string;
  processType: string | null;
  quantity: number | null;
  unit: string;
  status: string;
  requiresNda: boolean;
  exportControlRegime: string;
  closesAt: Date | null;
  publishedAt: Date | null;
  buyerWorkshop: { tradeName: string; city: string; slug: string };
  _count?: { quotes: number };
  ndaSigned?: boolean;
};

const statusTone: Record<string, "green" | "amber" | "neutral" | "blue" | "red"> = {
  PUBLISHED: "green",
  UNDER_REVIEW: "blue",
  AWARDED: "neutral",
  CLOSED: "neutral",
  CANCELLED: "red",
  EXPIRED: "neutral",
  DRAFT: "neutral",
};

export function RfqCard({ rfq }: { rfq: RfqCardData }) {
  const base = rfq.kind === "TENDER" ? "licitaciones" : "solicitudes";
  const closed = rfq.closesAt ? rfq.closesAt < new Date() : false;

  return (
    <Card className="transition-colors hover:border-steel-400">
      <Link href={`/${base}/${rfq.folio}`} className="block p-5">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs text-steel-500">{rfq.folio}</span>
          <Badge tone={statusTone[rfq.status] ?? "neutral"}>
            {RFQ_STATUS_LABEL[rfq.status as RfqStatus] ?? rfq.status}
          </Badge>
          {rfq.requiresNda && (
            <Badge tone={rfq.ndaSigned ? "green" : "amber"}>
              <LockIcon className="size-3" />
              {rfq.ndaSigned ? "NDA firmado" : "Requiere NDA"}
            </Badge>
          )}
          {rfq.exportControlRegime !== "NONE" && (
            <Badge tone="red">
              {EXPORT_REGIME_LABEL[rfq.exportControlRegime as ExportRegime] ?? rfq.exportControlRegime}
            </Badge>
          )}
        </div>

        <h3 className="font-medium text-steel-900">{rfq.title}</h3>
        <p className="mt-1.5 line-clamp-2 text-sm text-steel-600">{rfq.publicSummary}</p>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-steel-500">
          <span>
            <span className="text-steel-400">Publica:</span> {rfq.buyerWorkshop.tradeName}
          </span>
          <span>{rfq.buyerWorkshop.city}</span>
          {rfq.processType && <span>{rfq.processType}</span>}
          {rfq.quantity && (
            <span className="font-mono">
              {rfq.quantity.toLocaleString("es-MX")} {rfq.unit}
            </span>
          )}
          {typeof rfq._count?.quotes === "number" && (
            <span>
              {rfq._count.quotes} cotización{rfq._count.quotes === 1 ? "" : "es"}
            </span>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-steel-100 pt-3 text-xs">
          <span className="text-steel-400">Publicada {formatDate(rfq.publishedAt)}</span>
          <span className={closed ? "font-medium text-steel-500" : "font-medium text-amber-brand"}>
            {timeLeft(rfq.closesAt)}
          </span>
        </div>
      </Link>
    </Card>
  );
}
