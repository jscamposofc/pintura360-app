import { Suspense } from "react";
import DefinirPasswordForm from "./DefinirPasswordForm";

export const metadata = { title: "Definir palavra-passe — Pintura360" };

export default function DefinirPasswordPage() {
  return (
    <Suspense
      fallback={
        <section className="section-sm">
          <div className="container center">
            <p className="muted">A carregar…</p>
          </div>
        </section>
      }
    >
      <DefinirPasswordForm />
    </Suspense>
  );
}
