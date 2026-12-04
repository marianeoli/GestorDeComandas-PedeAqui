import Marca from "../Marca";
import { currency, type CustomerAccount, type Settings } from "../api";

export default function ComandaPaga({ account, settings, opening, error, onReopen }: {
  account: CustomerAccount;
  settings: Settings;
  opening: boolean;
  error: string;
  onReopen: () => void;
}) {
  return (
    <section className="mx-auto flex min-h-screen max-w-[420px] flex-col justify-center bg-[#FAFAFA] px-4 py-8">
      <div className="panel space-y-5 p-6 text-center">
        <Marca settings={settings} className="mx-auto w-32" />
        <div className="mx-auto grid size-12 place-items-center rounded-full bg-green-100 text-2xl font-bold text-green-800" aria-hidden="true">✓</div>
        <div>
          <p role="status" className="text-sm font-semibold text-green-800">Pagamento confirmado</p>
          <h1 className="mt-2 text-2xl font-extrabold">Obrigado pela visita!</h1>
        </div>
        <dl className="rounded-xl bg-[#F3F3F1] p-4">
          <dt className="text-sm text-muted-foreground">Total pago · Mesa {account.table_name}</dt>
          <dd className="mt-1 text-2xl font-extrabold">{currency(account.total ?? account.partial)}</dd>
        </dl>
        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        <button type="button" onClick={onReopen} disabled={opening} className="action w-full">
          {opening ? "Abrindo cardápio…" : "Reabrir comanda"}
        </button>
        <p className="text-sm text-muted-foreground">Seu próximo pedido vai iniciar uma nova comanda.</p>
      </div>
    </section>
  );
}
