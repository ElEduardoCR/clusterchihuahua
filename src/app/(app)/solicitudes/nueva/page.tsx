import { RfqFormPage } from "@/components/rfq-form-page";

export const metadata = { title: "Pedir cotización" };

export default function NewDirectRfqPage() {
  return <RfqFormPage kind="DIRECT" />;
}
