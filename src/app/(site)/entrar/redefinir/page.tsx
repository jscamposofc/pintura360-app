import { Suspense } from "react";
import RedefinirForm from "./RedefinirForm";

export const metadata = {
  title: "Redefinir palavra-passe — Pintura360",
  description: "Defina uma nova palavra-passe para a sua conta Pintura360.",
};

export default function RedefinirPage() {
  return (
    <Suspense
      fallback={
        <section className="conta-section">
          <div className="wrap center"><p className="muted">A carregar…</p></div>
        </section>
      }
    >
      <RedefinirForm />
    </Suspense>
  );
}
