import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import Motif from "@/components/Motif";
import LoginForm from "./LoginForm";

export default async function LoginPage() {
  const user = await getCurrentUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <main className="flex min-h-screen bg-surface">
      <section className="relative hidden w-1/2 items-center justify-center overflow-hidden bg-forest p-12 text-ink lg:flex">
        <div className="z-10 max-w-md text-center">
          <Motif name="hub" className="mx-auto mb-10 h-56 w-56" />
          <h1 className="font-display mb-6 text-7xl tracking-tight">Life Hub</h1>
          <p className="text-lg leading-relaxed text-white">
            Your Personal Command Center.
            <br />
            Organize your life, clear your mind, and achieve your goals.
          </p>
        </div>
      </section>

      <section className="relative flex flex-1 items-center justify-center bg-surface p-6 sm:p-12">
        <div className="absolute left-8 top-8 flex items-center gap-2 font-display text-2xl text-ink lg:hidden">
          <Motif name="hub" className="h-9 w-9" />
          Life Hub
        </div>

        <div className="w-full max-w-md space-y-8">
          <div className="text-center lg:text-left">
            <h2 className="font-display text-3xl text-ink">
              Welcome back
            </h2>
            <p className="mt-2 text-muted">
              Please enter your details to access your hub.
            </p>
          </div>

          <LoginForm />
        </div>
      </section>
    </main>
  );
}
