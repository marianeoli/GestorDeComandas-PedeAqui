import Marca from "../Marca";
import { useState, type FormEvent, type ReactNode } from "react";
import { api, useApi, type Detail, type Menu, type User } from "../api";
import Comandas from "./Comandas";
import PainelGestao from "./PainelGestao";
import Administrativo from "./Administrativo";

export function Notice({ message }: { message?: string }) {
  return message ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{message}</p> : null;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}

export function useAction() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function run(operation: () => Promise<unknown>, done?: () => void) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await operation();
      done?.();
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return { error, busy, run };
}

const tabs = ["Comandas", "Cozinha", "Financeiro", "Cardápio", "Histórico", "Caixa", "Equipe", "Configurações"] as const;
export type Tab = typeof tabs[number];

export default function Equipe() {
  const account = useApi<User>("/me", 3000);
  const menu = useApi<Menu>("/menu", 2000);
  const action = useAction();
  const [tab, setTab] = useState<Tab>(() => new URLSearchParams(window.location.search).get("aba") === "historico" ? "Histórico" : "Comandas");
  const [selected, setSelected] = useState<number>();
  const detail = useApi<Detail>(selected && tab === "Comandas" && account.data ? "/orders/" + selected : "", 1500);
  const user = account.data;
  function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    void action.run(() => api("/login", "POST", data), account.refresh);
  }
  if (!user) return <section className="staff min-h-screen p-6">
    <form className="panel max-w-sm mx-auto mt-12 space-y-4" onSubmit={login}>
      <Marca settings={menu.data?.settings ?? { name: "Cantina da Rose", logo: "" }} className="mx-auto w-36" />
      <h1>Acesso da equipe</h1>
      <Field label="E-mail"><input name="email" type="email" autoComplete="username" required /></Field>
      <Field label="Senha"><input name="password" type="password" autoComplete="current-password" required /></Field>
      <Notice message={action.error} />
      <button className="action w-full" disabled={action.busy}>Entrar</button>
    </form>
  </section>;

  const current = user.role === "admin" || tabs.indexOf(tab) < 2 ? tab : "Comandas";
  return <section className="staff min-h-screen">
    <header className="border-b border-border bg-white">
      <div className="max-w-7xl mx-auto px-4 py-3 flex justify-between items-center gap-3">
        <div className="flex gap-3 items-center">
          {menu.data && <Marca settings={menu.data.settings} className="w-24" />}
          <p className="text-xs text-muted-foreground">{user.name}</p>
        </div>
        <button className="secondary" onClick={() => void action.run(() => api("/logout", "POST"), () => {
          setSelected(undefined);
          setTab("Comandas");
          account.refresh();
        })}>Sair</button>
      </div>
      <nav aria-label="Painel da equipe" className="max-w-7xl mx-auto flex gap-2 overflow-x-auto px-4 pb-3">
        {(user.role === "admin" ? tabs : tabs.slice(0, 2)).map(value => <button className={current === value ? "action" : "secondary"}
          key={value} aria-current={current === value ? "page" : undefined} onClick={() => setTab(value)}>{value}</button>)}
      </nav>
    </header>
    <Notice message={action.error || menu.error} />
    {current === "Cozinha" ? <PainelGestao user={user} openOrder={id => { setSelected(id); setTab("Comandas"); }} />
      : <div className="max-w-7xl mx-auto p-4 md:p-6">
        {current === "Comandas" ? <Comandas menu={menu.data} selected={selected} select={setSelected} detail={detail} />
          : <Administrativo key={current} tab={current} settings={menu.data?.settings} refreshSettings={menu.refresh} />}
      </div>}
  </section>;
}
