import { useEffect, useRef, useState } from "react";
import Cardapio from "./screens/Cardapio";
import ItemDetalhe from "./screens/ItemDetalhe";
import RevisaoPedido from "./screens/RevisaoPedido";
import StatusPedido from "./screens/StatusPedido";
import Equipe from "./screens/Equipe";
import ComandaCliente from "./screens/ComandaCliente";
import ComandaPaga from "./screens/ComandaPaga";
import NomeCliente from "./screens/NomeCliente";
import { api, randomKey, type Batch, type CustomerAccount, type Menu, useApi } from "./api";

export interface ItemCardapio {
  id: string;
  nome: string;
  descricao: string;
  preco: number;
  categoria: string;
  imagem: string;
  extras?: string[];
}

export interface ItemComanda {
  id: string;
  item: ItemCardapio;
  quantidade: number;
  extras: string[];
  observacao: string;
}

const params = new URLSearchParams(window.location.search);
const mesaCode = params.get("mesa") || "04";
type CustomerView = "menu" | "status" | "account";

export default function App() {
  const team = document.querySelector('meta[name="pedeaqui-team"]') !== null;
  const [screen, setScreen] = useState<"cardapio" | "item" | "revisao">("cardapio");
  const [selected, setSelected] = useState<ItemCardapio>();
  const [editing, setEditing] = useState<number>();
  const [comanda, setComanda] = useState<ItemComanda[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [draftReady, setDraftReady] = useState(false);
  const [lastOrder, setLastOrder] = useState(params.get("pedido") || "");
  const [view, setView] = useState<CustomerView>(
    params.has("comanda") ? "account" : params.has("pedido") && !params.has("cardapio") ? "status" : "menu",
  );
  const token = view === "status" ? lastOrder : "";
  const [error, setError] = useState("");
  const [openingNewAccount, setOpeningNewAccount] = useState(false);
  const [confirmingDelivery, setConfirmingDelivery] = useState(false);
  const busy = useRef(false);
  const attempt = useRef("");
  const draftPath = "/customer/draft?" + new URLSearchParams({ table: mesaCode });
  const draft = useApi<{ items: ItemComanda[]; last_order: string | null; customer_name: string | null }>(!team && !draftReady ? draftPath : "");
  useEffect(() => {
    if (draft.data && !draftReady) {
      setComanda(draft.data.items);
      setCustomerName(draft.data.customer_name ?? "");
      const savedOrder = draft.data.last_order;
      if (savedOrder) setLastOrder(previous => previous || savedOrder);
      setDraftReady(true);
    }
  }, [draft.data, draftReady]);
  const menu = useApi<Menu>(team ? "" : "/menu?" + new URLSearchParams({ table: mesaCode }), 2000);
  const mesa = menu.data?.table_name ?? mesaCode;
  const status = useApi<Batch>(!team && token ? "/customer/orders/" + encodeURIComponent(token) : "", 2000);
  const account = useApi<CustomerAccount>(!team && lastOrder
    ? "/customer/orders/" + encodeURIComponent(lastOrder) + "/account" : "", 2000);
  const accountTotal = account.data
    ? account.data.status === "CANCELADA" ? 0 : account.data.total ?? account.data.partial
    : lastOrder ? null : 0;
  const total = comanda.reduce((value, entry) => value + entry.item.preco * entry.quantidade, 0);
  const count = comanda.reduce((value, entry) => value + entry.quantidade, 0);
  const items = (menu.data?.products ?? []).map(product => ({
    id: String(product.id), nome: product.name, descricao: product.description, categoria: product.category_name,
    preco: product.price / 100, imagem: product.image, extras: product.extras,
  }));

  function navigateCustomer(next: CustomerView, orderKey = lastOrder) {
    const url = new URL(window.location.href);
    if (orderKey) url.searchParams.set("pedido", orderKey);
    else url.searchParams.delete("pedido");
    url.searchParams.delete("cardapio");
    url.searchParams.delete("comanda");
    if (next === "menu" && orderKey) url.searchParams.set("cardapio", "1");
    if (next === "account") url.searchParams.set("comanda", "1");
    window.history.replaceState(null, "", url);
    setView(next);
    window.scrollTo(0, 0);
  }

  async function saveName(name: string) {
    if (busy.current) return;
    busy.current = true;
    setSavingName(true);
    setError("");
    try {
      const result = await api<{ name: string }>("/customer/profile", "POST", { table: mesaCode, name });
      setCustomerName(result.name);
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      busy.current = false;
      setSavingName(false);
    }
  }

  async function saveDraft(items: ItemComanda[], next: () => void) {
    if (busy.current) return;
    busy.current = true;
    setError("");
    try {
      await api(draftPath, "PUT", { items });
      setComanda(items);
      next();
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      busy.current = false;
    }
  }

  async function confirm() {
    if (busy.current) return;
    busy.current = true;
    setError("");
    try {
      const key = attempt.current || randomKey();
      attempt.current = key;
      await api("/customer/orders", "POST", {
        table: mesaCode, token: key,
        items: comanda.map(entry => ({ product_id: Number(entry.item.id), qty: entry.quantidade, extras: entry.extras, note: entry.observacao })),
      });
      setLastOrder(key);
      navigateCustomer("status", key);
      setComanda([]);
      setScreen("cardapio");
      attempt.current = "";
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      busy.current = false;
    }
  }

  async function confirmDelivery() {
    if (!token || confirmingDelivery) return;
    setConfirmingDelivery(true);
    setError("");
    try {
      await api("/customer/orders/" + encodeURIComponent(token) + "/delivery", "POST");
      status.refresh();
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setConfirmingDelivery(false);
    }
  }

  async function reopenAccount() {
    if (!lastOrder || busy.current) return;
    busy.current = true;
    setOpeningNewAccount(true);
    setError("");
    try {
      await api("/customer/orders/" + encodeURIComponent(lastOrder) + "/new-account", "POST");
      setLastOrder("");
      setScreen("cardapio");
      navigateCustomer("menu", "");
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      busy.current = false;
      setOpeningNewAccount(false);
    }
  }

  function openMenu() {
    setScreen("cardapio");
    navigateCustomer("menu");
  }

  function edit(item: ItemCardapio, index?: number) {
    setSelected(item);
    setEditing(index);
    setScreen("item");
  }

  const batch = status.data;
  const ordered = batch?.items.filter(line => !line.cancelled).map(line => ({
    id: String(line.id), quantidade: line.qty, extras: line.extras, observacao: line.note,
    item: { id: String(line.product_id), nome: line.name, preco: line.price / 100, imagem: line.image, categoria: "", descricao: "" },
  })) ?? [];

  if (!team && account.data?.status === "PAGA" && menu.data) {
    return <main><ComandaPaga account={account.data} settings={menu.data.settings}
      opening={openingNewAccount} error={error} onReopen={reopenAccount} /></main>;
  }

  if (!team && view === "menu" && draftReady && menu.data && !customerName) {
    return <main><NomeCliente mesa={mesa} settings={menu.data.settings} saving={savingName}
      error={error} onContinue={saveName} /></main>;
  }

  return (
    <div className="min-h-full bg-[#FAFAFA]">
      <main>
        {team ? <Equipe /> : <>
          {(error || menu.error || status.error || draft.error) && <p role="alert" className="max-w-[420px] mx-auto p-3 bg-red-50 text-red-800">{error || menu.error || status.error || draft.error}</p>}
          {menu.data && draftReady && view === "menu" && screen === "cardapio" && <Cardapio mesa={mesa} settings={menu.data.settings}
            categorias={menu.data.categories.map(category => category.name)} itens={items}
            comanda={comanda} totalItems={count} totalValue={total} accountTotal={accountTotal} onSelectItem={edit}
            onVerComanda={() => setScreen("revisao")} onMinhaComanda={() => navigateCustomer("account")} />}
          {view === "menu" && screen === "item" && selected && <ItemDetalhe item={selected}
            editingEntry={editing === undefined ? null : comanda[editing]}
            onBack={() => setScreen(editing === undefined ? "cardapio" : "revisao")}
            onAdd={entry => {
              const next = editing === undefined ? [...comanda, entry] : comanda.map((line, index) => index === editing ? entry : line);
              void saveDraft(next, () => setScreen(editing === undefined ? "cardapio" : "revisao"));
            }} />}
          {view === "menu" && screen === "revisao" && <RevisaoPedido mesa={mesa} comanda={comanda} totalValue={total}
            onBack={() => setScreen("cardapio")} onRemove={index => void saveDraft(comanda.filter((_, i) => i !== index), () => {})}
            onEdit={index => edit(comanda[index].item, index)} onConfirm={confirm} />}
          {token && !batch && status.error && <button className="action m-4" onClick={() => { setLastOrder(""); navigateCustomer("menu", ""); }}>Voltar ao cardápio</button>}
          {token && batch && menu.data && <StatusPedido mesa={batch.table_name} comanda={ordered}
            settings={menu.data.settings} created={batch.created}
            status={batch.status === "done" ? "ready" : batch.status === "prep" ? "prep" : "received"}
            encerramento={batch.order_status === "PAGA" ? "Comanda paga" : batch.order_status === "CANCELADA" || !ordered.length ? "Pedido cancelado" : undefined}
            delivery={batch} confirmingDelivery={confirmingDelivery}
            onConfirmDelivery={batch.order_status === "ABERTA" && batch.status === "done" && ordered.length && !batch.delivered_at ? confirmDelivery : undefined}
            onNovoPedido={openMenu} accountTotal={accountTotal} onMinhaComanda={() => navigateCustomer("account")} />}
          {view === "account" && menu.data && (lastOrder || draftReady) && <ComandaCliente
            mesa={mesa} settings={menu.data.settings} account={account.data} error={account.error} loading={Boolean(lastOrder)}
            onBack={openMenu} onTrack={lastOrder && !account.error ? () => navigateCustomer("status") : undefined} />}
          {draft.error && <button className="secondary m-4" onClick={draft.refresh}>Tentar novamente</button>}
          {(!menu.data && !menu.error || view === "menu" && !draftReady && !draft.error) && <p className="p-4 text-center">Carregando cardápio…</p>}
        </>}
      </main>
    </div>
  );
}
