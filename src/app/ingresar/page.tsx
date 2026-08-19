import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "./login-form";

export const metadata = { title: "Ingresar" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/panel");
  return (
    <AuthShell
      title="Ingresar"
      subtitle="Accede al tablero de licitaciones y solicitudes del clúster."
      footer={
        <>
          ¿Tu taller aún no está en el clúster?{" "}
          <Link href="/registro" className="font-medium text-amber-brand underline underline-offset-4">
            Registrarlo
          </Link>
        </>
      }
    >
      <LoginForm />
    </AuthShell>
  );
}
