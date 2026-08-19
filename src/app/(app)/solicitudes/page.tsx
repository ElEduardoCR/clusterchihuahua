import { requireUser } from "@/lib/auth";
import { RfqList, type RfqListSearchParams } from "@/components/rfq-list";

export const metadata = { title: "Solicitudes directas" };

export default async function DirectRfqPage({
  searchParams,
}: {
  searchParams: Promise<RfqListSearchParams>;
}) {
  const user = await requireUser();
  return <RfqList kind="DIRECT" user={user} searchParams={await searchParams} />;
}
