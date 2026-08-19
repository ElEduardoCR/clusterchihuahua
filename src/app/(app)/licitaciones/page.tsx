import { requireUser } from "@/lib/auth";
import { RfqList, type RfqListSearchParams } from "@/components/rfq-list";

export const metadata = { title: "Licitaciones" };

export default async function TendersPage({
  searchParams,
}: {
  searchParams: Promise<RfqListSearchParams>;
}) {
  const user = await requireUser();
  return <RfqList kind="TENDER" user={user} searchParams={await searchParams} />;
}
