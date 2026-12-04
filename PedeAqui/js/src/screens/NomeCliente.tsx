import { useState } from "react";
import Marca from "../Marca";
import type { Settings } from "../api";

export default function NomeCliente({ mesa, settings, saving, error, onContinue }: {
  mesa: string;
  settings: Settings;
  saving: boolean;
  error: string;
  onContinue: (name: string) => void;
}) {
  const [name, setName] = useState("");
  return (
    <section className="mx-auto flex min-h-screen max-w-[420px] items-center bg-[#FAFAFA] p-4">
      <form className="panel w-full space-y-4 p-6" onSubmit={event => {
        event.preventDefault();
        if (name.trim()) onContinue(name.trim());
      }}>
        <div className="flex items-center justify-between gap-3">
          <Marca settings={settings} className="w-28" />
          <span className="rounded-xl bg-primary/10 px-3 py-1.5 text-sm font-bold text-primary">Mesa {mesa}</span>
        </div>
        <div>
          <h1 className="text-2xl font-extrabold">Qual é o seu nome?</h1>
          <p className="mt-1 text-sm text-muted-foreground">Assim a equipe sabe para quem é o pedido.</p>
        </div>
        <label className="field">
          <span>Seu nome</span>
          <input autoComplete="given-name" required maxLength={60} value={name} onChange={event => setName(event.target.value)} />
        </label>
        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        <button type="submit" className="action w-full" disabled={saving || !name.trim()}>
          {saving ? "Salvando…" : "Ver cardápio"}
        </button>
      </form>
    </section>
  );
}
