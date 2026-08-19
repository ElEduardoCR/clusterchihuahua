import { RfqFormPage } from "@/components/rfq-form-page";

export const metadata = { title: "Publicar licitación" };

export default function NewTenderPage() {
  return <RfqFormPage kind="TENDER" />;
}
