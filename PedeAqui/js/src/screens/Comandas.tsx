import { useState, type FormEvent } from "react";
import { api, cardapioUrl, cents, currency, dateTime, stages, useApi, type DeliveryInfo, type Detail, type Line, type Menu, type Order, type Product } from "../api";
import { Field, Notice, useAction } from "./Equipe";

type Selection = number | undefined;

export default function Comandas({ menu, selected, select, detail }: {
  menu?: Menu; selected: Selection; select: (value: Selection) => void; detail: ReturnType<typeof useApi<Detail>>;
}) {
  const list = useApi<Order[]>("/orders", 1500);
  const [search, setSearch] = useState("");
  const [opening, setOpening] = useState(false);
  const [qr, setQr] = useState(new URLSearchParams(window.location.search).has("qr"));
  const tables = useApi<{ mesas: { numero: number }[] }>("/tables", 2500);
  const [address, setAddress] = useState(cardapioUrl());
  const [registered, setRegistered] = useState("");
  const tableAction = useAction();
  const action = useAction();
  const numbers = tables.data?.mesas.map(({ numero }) => String(numero).padStart(2, "0")) ?? [];
  const filtered = (list.data ?? []).filter(order => [order.customer, order.table_name, order.code, order.delivery ? "Delivery" : ""]
    .some(value => value.toLowerCase().includes(search.trim().toLowerCase())));

  function registerTable(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRegistered("");
    const form = event.currentTarget;
    const number = Number(new FormData(form).get("number"));
    void tableAction.run(() => api("/tables", "POST", { number }), () => {
      form.reset();
      tables.refresh();
      setRegistered(String(number).padStart(2, "0"));
    });
  }

  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    void action.run(async () => {
      const result = await api<{ id: number }>("/orders", "POST", { ...Object.fromEntries(fields), people: Number(fields.get("people")) });
      select(result.id);
      setOpening(false);
      list.refresh();
    });
  }
  if (selected) return <div className="space-y-4">
    <button className="secondary" onClick={() => { select(undefined); list.refresh(); }}>Voltar às comandas</button>
    <Notice message={detail.error} />
    {detail.data ? <Comanda key={selected} order={detail.data} menu={menu} refresh={detail.refresh}
      exit={() => { select(undefined); list.refresh(); }} /> : !detail.error && <p>Carregando comanda…</p>}
  </div>;
  return <div className="space-y-4">
    <div className="flex flex-wrap justify-between items-center gap-3">
      <h1>Comandas abertas</h1>
      <div className="flex gap-2"><button className="secondary" onClick={() => setQr(!qr)}>QR Code da mesa</button>
        <button className="action" onClick={() => setOpening(!opening)}>{opening ? "Cancelar abertura" : "Abrir comanda"}</button></div>
    </div>
    <Notice message={list.error || action.error} />
    {qr && <section className="panel space-y-4">
      <h2>QR Codes das mesas</h2>
      <Field label="Endereço acessível pelo celular"><input type="url" value={address} onChange={e => setAddress(e.target.value)} /></Field>
      <form onSubmit={registerTable} className="flex flex-wrap items-end gap-2">
        <Field label="Número da nova mesa"><input name="number" type="number" min="1" max="65535" step="1" required /></Field>
        <button className="action" disabled={tableAction.busy}>Cadastrar mesa e gerar QR Code</button>
      </form>
      {registered && <p role="status" className="text-sm font-semibold text-green-800">QR Code da mesa {registered} pronto para baixar.</p>}
      <Notice message={tableAction.error || tables.error || (numbers.length > 0 && !qrImage(numbers[0], address) ? "Informe o endereço completo do cardápio." : undefined)} />
      {["localhost", "127.0.0.1"].includes(window.location.hostname) && <p className="text-sm text-muted-foreground">Para usar fora deste computador, informe o endereço público do cardápio.</p>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
        {numbers.map(table => {
          const qrUrl = qrImage(table, address);
          return qrUrl && <div key={table} className="rounded-xl border border-border p-3 text-center">
            <h3 className="font-semibold">Mesa {table}</h3>
            <img className="mx-auto" alt={`QR Code da mesa ${table}`} src={qrUrl} width="140" height="140" />
            <a className="text-sm font-semibold text-primary underline" href={qrUrl} download={`mesa-${table}.svg`}>
              Baixar SVG<span className="sr-only"> da mesa {table}</span>
            </a>
          </div>;
        })}
      </div>
    </section>}
    {opening && <form className="panel grid gap-3 sm:grid-cols-2" onSubmit={create}>
      <Field label="Nome do cliente"><input name="customer" required maxLength={200} /></Field>
      <Field label="Número da mesa ou Balcão/Retirada"><input name="table" required list="order-tables" />
        <datalist id="order-tables"><option value="Balcão/Retirada" />{numbers.map(table => <option value={table} key={table} />)}</datalist></Field>
      <Field label="Código (opcional)"><input name="code" placeholder="Automático" maxLength={40} /></Field>
      <Field label="Quantidade de pessoas"><input name="people" type="number" min="1" max="999" defaultValue="1" required /></Field>
      <Field label="Observação geral"><textarea name="note" maxLength={500} /></Field>
      <button className="action self-end" disabled={action.busy}>Salvar comanda</button>
    </form>}
    <Field label="Buscar por cliente, mesa ou código"><input type="search" value={search} onChange={e => setSearch(e.target.value)} /></Field>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {filtered.map(order => <button className="panel text-left hover:border-primary" key={order.id} onClick={() => select(order.id)}>
        <div className="flex justify-between gap-2"><strong>{tableLabel(order.table_name)}</strong><span className="status-pill">{order.delivery ? "Delivery · Pendente" : "Aberta"}</span></div>
        <p className="mt-2 font-semibold">{order.customer} · #{order.code}</p>
        <p className="text-sm text-muted-foreground">{dateTime(order.opened)}</p>
        <p className="mt-3 text-xl font-extrabold text-primary">{currency(Number(order.partial) + (order.delivery?.fee ?? 0))}</p>
      </button>)}
    </div>
    {list.data && !filtered.length && <p className="text-muted-foreground">Nenhuma comanda aberta encontrada.</p>}
  </div>;
}

declare global {
  interface Window { qrcode: (version: number, correction: string) => QRCode }
}

interface QRCode {
  addData(value: string, mode: string): void;
  make(): void;
  createSvgTag(cellSize: number, margin: number): string;
}

function qrImage(table: string, address: string) {
  if (!/^\d{1,10}$/.test(table) || Number(table) < 1) return "";
  try {
    const url = new URL(address);
    if (!["http:", "https:"].includes(url.protocol)) return "";
    url.searchParams.set("mesa", String(Number(table)).padStart(2, "0"));
    const library = window.qrcode;
    const code = library(0, "M");
    code.addData(url.href, "Byte");
    code.make();
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(code.createSvgTag(4, 16));
  } catch {
    return "";
  }
}

export function tableLabel(table: string) {
  return /^\d+$/.test(table) ? "Mesa " + table : table;
}

export function DeliveryDetails({ info }: { info: DeliveryInfo }) {
  return <div className="mt-2 rounded-xl bg-muted p-3 text-sm">
    <p className="font-semibold">{info.type === "delivery" ? "Entrega" : "Retirada no balcão"}</p>
    <p>WhatsApp: +55 {info.phone}</p>
    {info.address && <p>{[info.address.street, info.address.number, info.address.district, info.address.reference].filter(Boolean).join(", ")}</p>}
    <p>Pagamento solicitado: {info.method}{info.change !== null ? " · Troco para " + currency(info.change) : ""}</p>
    {info.type === "delivery" && <p>Taxa de entrega: {currency(info.fee)}</p>}
  </div>;
}

function Comanda({ order, menu, refresh, exit }: { order: Detail; menu?: Menu; refresh: () => void; exit: () => void }) {
  const base = "/orders/" + order.id;
  const action = useAction();
  const [mode, setMode] = useState<"pay" | "transfer" | "cancel">();
  const [productId, setProductId] = useState("");
  const product = menu?.products.find(value => String(value.id) === productId);
  return <div className="space-y-4">
    <div className="panel">
      <h1>{tableLabel(order.table_name)} · #{order.code}</h1>
      <p>{order.customer} · {order.people} pessoa(s) · {dateTime(order.opened)}</p>
      {order.delivery && <DeliveryDetails info={order.delivery} />}
      {order.note && <p className="mt-2 text-muted-foreground">{order.note}</p>}
      <p className="mt-2 font-extrabold text-primary">{currency(order.partial + (order.delivery?.fee ?? 0))}</p>
    </div>
    <Notice message={action.error} />
    <div className="grid lg:grid-cols-2 gap-4">
      <div className="panel space-y-3">
        <h2>Itens lançados</h2>
        {order.items.length === 0 && <p className="text-muted-foreground">Nenhum item lançado.</p>}
        {order.items.map(line => <div key={line.id} className="border-b border-border pb-3">
          <div className="flex justify-between gap-2"><strong>{line.qty}× {line.name}</strong><span>{currency(line.qty * line.price)}</span></div>
          <p className="text-sm text-muted-foreground">{[line.cancelled ? "Cancelado" : line.delivered_at ? "Entregue" : stages[line.stage], ...line.extras, line.note].filter(Boolean).join(" · ")}</p>
          {!line.cancelled && order.status === "ABERTA" && <form key={line.qty} className="mt-2 flex flex-wrap gap-2 items-end" onSubmit={event => {
            event.preventDefault();
            const qty = Number(new FormData(event.currentTarget).get("qty"));
            void action.run(() => api(base + "/items/" + line.id, "PATCH", { qty }), refresh);
          }}>
            <Field label="Quantidade"><input className="w-24" name="qty" type="number" min="1" max="99" required defaultValue={line.qty} /></Field>
            <button className="secondary" disabled={action.busy}>Atualizar</button>
            <button className="secondary" type="button" disabled={action.busy}
              onClick={() => void action.run(() => api(base + "/items/" + line.id, "PATCH", { cancel: true }), refresh)}>Cancelar item</button>
          </form>}
        </div>)}
      </div>
      {order.status === "ABERTA" && <div className="panel space-y-3">
        <h2>Lançar item</h2>
        <Field label="Produto"><select value={productId} onChange={e => setProductId(e.target.value)}>
          <option value="">Selecione</option>
          {menu?.products.map(item => <option key={item.id} value={item.id}>{item.name} · {currency(item.price)}</option>)}
        </select></Field>
        {product && <Launch key={product.id} product={product} busy={action.busy} onSubmit={(qty, note, extras) =>
          void action.run(() => api(base + "/items", "POST", { items: [{ product_id: product.id, qty, note, extras }] }), () => { refresh(); setProductId(""); })} />}
      </div>}
    </div>
    {order.status === "ABERTA" && <section className="panel space-y-4">
      <div className="flex flex-wrap gap-2">
        <button className="action" onClick={() => setMode("pay")}>Fechar e pagar</button>
        {!order.delivery && <button className="secondary" onClick={() => setMode("transfer")}>Transferir mesa</button>}
        <button className="secondary" onClick={() => setMode("cancel")}>Cancelar comanda</button>
      </div>
      {mode === "pay" && menu && <Checkout order={order} settings={menu.settings} busy={action.busy}
        onPay={data => void action.run(() => api(base + "/pay", "POST", data), exit)} />}
      {mode === "transfer" && <form className="flex flex-wrap gap-2 items-end" onSubmit={event => {
        event.preventDefault();
        const table = new FormData(event.currentTarget).get("table");
        void action.run(() => api(base, "PATCH", { table }), () => { refresh(); setMode(undefined); });
      }}>
        <Field label="Nova mesa ou Balcão/Retirada"><input name="table" required /></Field>
        <button className="action" disabled={action.busy}>Confirmar transferência</button>
      </form>}
      {mode === "cancel" && <div className="flex flex-wrap gap-2 items-center">
        <p>Confirma o cancelamento da comanda #{order.code}?</p>
        <button className="action" disabled={action.busy} onClick={() => void action.run(() => api(base, "PATCH", { cancel: true }), exit)}>Confirmar cancelamento</button>
        <button className="secondary" onClick={() => setMode(undefined)}>Voltar</button>
      </div>}
    </section>}
  </div>;
}

function Launch({ product, busy, onSubmit }: { product: Product; busy: boolean; onSubmit: (qty: number, note: string, extras: string[]) => void }) {
  return <form className="space-y-3" onSubmit={event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onSubmit(Number(data.get("qty")), String(data.get("note")), data.getAll("extras").map(String));
  }}>
    <Field label="Quantidade"><input name="qty" type="number" defaultValue="1" min="1" max="99" required /></Field>
    {product.extras.length > 0 && <fieldset><legend className="font-semibold">Adicionais</legend>
      {product.extras.map(extra => <label key={extra} className="flex items-center gap-2"><input type="checkbox" name="extras" value={extra} />{extra}</label>)}
    </fieldset>}
    <Field label="Observação do item"><textarea name="note" maxLength={500} placeholder="Ex. sem cebola" /></Field>
    <button className="action" disabled={busy}>Enviar à cozinha</button>
  </form>;
}

function Checkout({ order, settings, busy, onPay }: {
  order: Detail; settings: Menu["settings"]; busy: boolean; onPay: (data: unknown) => void;
}) {
  const [service, setService] = useState(false);
  const [discount, setDiscount] = useState("0");
  const [split, setSplit] = useState(false);
  const [parts, setParts] = useState(2);
  const groups = new Map<string | null, { lines: Line[]; subtotal: number }>();
  for (const line of order.items) {
    if (line.cancelled) continue;
    const name = line.customer_name ?? null;
    const group = groups.get(name) ?? { lines: [], subtotal: 0 };
    group.lines.push(line);
    group.subtotal += line.price * line.qty;
    groups.set(name, group);
  }
  const charge = service ? Math.round(order.partial * settings.service / 10000) : 0;
  const deliveryFee = order.delivery?.fee ?? 0;
  const total = order.partial + charge + deliveryFee - cents(discount);
  return <form className="space-y-3" onSubmit={event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payments = form.getAll("method").map((method, index) => ({ method, amount: split ? cents(String(form.get("amount" + index))) : total }));
    onPay({ service, discount: cents(discount), payments, expected_total: total });
  }}>
    <h2>Fechamento e pagamento</h2>
    {groups.size > 0 && <section aria-label="Consumo por pessoa" className="space-y-2">
      <h3 className="text-sm font-semibold">Consumo por pessoa</h3>
      {[...groups].map(([name, group]) => <div key={name === null ? "unknown" : "name:" + name} className="rounded-xl border border-border p-3">
        <div className="flex justify-between gap-3">
          <h4 className="font-bold">{name ?? "Sem nome registrado"}</h4>
          <strong className="shrink-0">{currency(group.subtotal)}</strong>
        </div>
        <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
          {group.lines.map(line => <li key={line.id} className="flex justify-between gap-3">
            <span>{line.qty}× {line.name}</span>
            <span className="shrink-0">{currency(line.price * line.qty)}</span>
          </li>)}
        </ul>
      </div>)}
    </section>}
    <p>Subtotal <strong>{currency(order.partial)}</strong></p>
    {order.delivery?.type === "delivery" && <p>Taxa de entrega <strong>{currency(deliveryFee)}</strong></p>}
    <label className="flex items-center gap-2"><input type="checkbox" checked={service} onChange={e => setService(e.target.checked)} />
      Taxa de serviço ({settings.service / 100}%) · {currency(charge)}</label>
    <Field label="Desconto (R$)"><input type="number" min="0" max={(order.partial + charge + deliveryFee) / 100} step="0.01" value={discount} onChange={e => setDiscount(e.target.value)} /></Field>
    <p className="text-xl font-extrabold text-primary">Total {currency(total)}</p>
    <label className="flex items-center gap-2"><input type="checkbox" checked={split} onChange={e => setSplit(e.target.checked)} />Dividir pagamento</label>
    {Array.from({ length: split ? parts : 1 }, (_, index) => <div className="grid gap-2 sm:grid-cols-2" key={index}>
      <Field label={split ? "Forma de pagamento " + (index + 1) : "Forma de pagamento"}><select name="method" required defaultValue={index === 0 ? order.delivery?.method : undefined}>
        {settings.methods.map(method => <option key={method}>{method}</option>)}
      </select></Field>
      {split && <Field label="Valor (R$)"><input name={"amount" + index} type="number" min={total ? "0.01" : "0"} step="0.01" required /></Field>}
    </div>)}
    {split && <div className="flex flex-wrap gap-2">
      {parts < 12 && <button type="button" className="secondary" onClick={() => setParts(parts + 1)}>Adicionar parcela</button>}
      {parts > 2 && <button type="button" className="secondary" onClick={() => setParts(parts - 1)}>Remover última parcela</button>}
    </div>}
    <button className="action" disabled={busy || total < 0}>Confirmar pagamento</button>
  </form>;
}
