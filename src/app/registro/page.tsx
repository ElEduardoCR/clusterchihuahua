import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthShell } from "@/components/auth-shell";
import { RegisterForm } from "./register-form";

export const metadata = { title: "Registrar taller" };

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.workshopId ? "/panel" : "/registro/taller");

  return (
    <AuthShell
      title="Crear cuenta"
      subtitle="Paso 1 de 2: tus datos. Después registras el taller."
      footer={
        <>
          ¿Ya tienes cuenta?{" "}
          <Link href="/ingresar" className="font-medium text-amber-brand underline underline-offset-4">
            Ingresar
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
