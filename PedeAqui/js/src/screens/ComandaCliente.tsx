import Marca from "../Marca";
import { currency, stages, type CustomerAccount, type Settings } from "../api";

export default function ComandaCliente({ mesa, settings, account, error, loading, onBack, onTrack }: {
  mesa: string;
  settings: Settings;
  account?: CustomerAccount;
  error?: string;
  loading: boolean;
  onBack: () => void;
  onTrack?: () => void;
}) {
  const paid = account?.status === "PAGA";
  const cancelled = account?.status === "CANCELADA";
  return (
    <section className="mx-auto min-h-screen max-w-[420px] bg-[#FAFAFA]">
      <header className="border-b border-border bg-white p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <Marca settings={settings} className="w-24" />
          <span className="rounded-xl bg-primary/10 px-3 py-1.5 text-sm font-bold text-primary">Mesa {account?.table_name ?? mesa}</span>
        </div>
        <h1 className="text-2xl font-extrabold">Minha comanda</h1>
      </header>
      <div className="space-y-4 p-4">
        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-800">{error}</p>}
        {!account && !error && <p className="panel">{loading ? "Carregando comanda…" : "Seus itens aparecem aqui depois que você enviar o primeiro pedido."}</p>}
        {account && <>
          <div className="panel">
            <p className="text-sm font-semibold text-muted-foreground">{paid ? "Total pago" : cancelled ? "Comanda cancelada" : "Total parcial"}</p>
            {!cancelled && <p className="text-3xl font-extrabold text-primary">{currency(account.total ?? account.partial)}</p>}
            {paid && Boolean(account.service || account.discount) && <dl className="mt-3 space-y-1 text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{currency(account.subtotal ?? account.partial)}</dd></div>
              {Boolean(account.service) && <div className="flex justify-between"><dt>Taxa de serviço</dt><dd>{currency(account.service ?? 0)}</dd></div>}
              {Boolean(account.discount) && <div className="flex justify-between"><dt>Desconto</dt><dd>−{currency(account.discount ?? 0)}</dd></div>}
            </dl>}
          </div>
          <div className="panel space-y-3">
            <h2 className="font-bold">Itens pedidos</h2>
            {account.items.length === 0 && <p className="text-sm text-muted-foreground">Nenhum item lançado.</p>}
            <ul className="divide-y divide-border">
              {account.items.map(item => <li key={item.id} className="flex justify-between gap-3 py-2">
                <div>
                  <p className="text-sm font-semibold">{item.qty}× {item.name}</p>
                  <p className="text-xs text-muted-foreground">{cancelled || item.cancelled ? "Cancelado" : item.delivered_at ? "Entregue" : stages[item.stage]}</p>
                </div>
                {!item.cancelled && !cancelled && <span className="shrink-0 text-sm font-semibold">{currency(item.price * item.qty)}</span>}
              </li>)}
            </ul>
          </div>
        </>}
        {!paid && !cancelled && <p className="rounded-xl bg-primary/10 p-3 text-sm font-semibold">
          Ao terminar, vá ao balcão para pagar a comanda.
        </p>}
        {onTrack && <button type="button" onClick={onTrack} className="secondary w-full">Acompanhar último pedido</button>}
        <button type="button" onClick={onBack} className="action w-full">Voltar ao cardápio</button>
      </div>
    </section>
  );
}
