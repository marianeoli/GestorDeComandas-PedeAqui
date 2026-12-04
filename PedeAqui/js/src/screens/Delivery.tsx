import { useEffect, useRef, useState, type FormEvent } from "react";
import type { ItemCardapio, ItemComanda } from "../App";
import { api, cents, currency, randomKey, useApi, type DeliveryInfo, type Menu } from "../api";
import Marca from "../Marca";
import Cardapio from "./Cardapio";
import ItemDetalhe from "./ItemDetalhe";
import { Field, Notice } from "./Equipe";

interface Receipt {
  code: string;
  customer: string;
  delivery: DeliveryInfo;
  subtotal: number;
  items: { name: string; qty: number; price: number; extras: string[]; note: string }[];
}

function methodLabel(method: string) {
  return method === "Crédito" || method === "Débito" ? "Cartão na entrega (" + method + ")" : method;
}

function whatsappLink(receipt: Receipt, company: string) {
  const { delivery, customer, code, items, subtotal } = receipt;
  const address = delivery.address;
  const lines = items.map(item => [
    `${item.qty}× ${item.name} · ${currency(item.price * item.qty)}`,
    item.extras.length ? "  Adicionais: " + item.extras.join(", ") : "",
    item.note ? "  Observação: " + item.note : "",
  ].filter(Boolean).join("\n"));
  const message = [
    "🍽️ *Pedido " + code + " — " + company + "*",
    "👤 " + customer + " · WhatsApp: +55 " + delivery.phone,
    address ? "🛵 Entrega: " + [address.street, address.number, address.district, address.reference].filter(Boolean).join(", ")
      : "📍 Retirada no balcão",
    "", "*Itens*", ...lines, "",
    "Subtotal: " + currency(subtotal), "Taxa de entrega: " + currency(delivery.fee),
    "*Total: " + currency(subtotal + delivery.fee) + "*",
    "💳 Pagamento: " + methodLabel(delivery.method),
    ...(delivery.change === null ? [] : ["Troco para: " + currency(delivery.change)]),
    "", "Oi! Podemos combinar a confirmação e o pagamento por aqui?",
  ].join("\n");
  return "https://wa.me/55" + delivery.whatsapp + "?text=" + encodeURIComponent(message);
}

export default function Delivery() {
  const menu = useApi<Menu>("/menu", 2500);
  const [cart, setCart] = useState<ItemComanda[]>([]);
  const [checkout, setCheckout] = useState(false);
  const [selected, setSelected] = useState<{ item: ItemCardapio; edit?: ItemComanda }>();
  const [type, setType] = useState<DeliveryInfo["type"]>("delivery");
  const [method, setMethod] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<Receipt>();
  const dialog = useRef<HTMLDialogElement>(null);
  const busy = useRef(false);
  const key = useRef("");

  useEffect(() => {
    if (selected && dialog.current && !dialog.current.open) dialog.current.showModal();
    if (!selected && dialog.current?.open) dialog.current.close();
  }, [selected]);

  const settings = menu.data?.settings;
  const config = settings?.delivery_config;
  if (!settings || !config) return <main className="mx-auto max-w-[420px] p-4">
    {menu.error ? <Notice message={menu.error} /> : <p>Carregando cardápio…</p>}
  </main>;

  const company = settings.name;
  const open = config.open && Boolean(config.whatsapp);
  const products: ItemCardapio[] = (menu.data?.products ?? []).map(p => ({
    id: String(p.id), nome: p.name, descricao: p.description, categoria: p.category_name,
    preco: p.price / 100, imagem: p.image, extras: p.extras,
  }));
  const productMap = new Map(products.map(product => [product.id, product]));
  const items = cart.map(entry => {
    const latest = productMap.get(entry.item.id);
    return { ...entry, item: latest ?? entry.item,
      unavailable: !latest || entry.extras.some(extra => !latest.extras?.includes(extra)) };
  });
  const count = items.reduce((sum, entry) => sum + entry.quantidade, 0);
  const subtotal = items.reduce((sum, entry) => sum + cents(String(entry.item.preco)) * entry.quantidade, 0);
  const fee = type === "delivery" ? config.fee : 0;
  const total = subtotal + fee;
  const unavailable = items.some(entry => entry.unavailable);
  const minimum = subtotal < config.minimum;
  const selectedMethod = settings.methods.includes(method) ? method : settings.methods[0] ?? "";

  function changePage(next: boolean) {
    setCheckout(next);
    setError("");
    window.scrollTo(0, 0);
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || !open || !count || unavailable || minimum) return;
    const form = new FormData(event.currentTarget);
    const change = String(form.get("change") ?? "");
    const address = Object.fromEntries(["street", "number", "district", "reference"].map(field => [field, form.get(field)]));
    busy.current = true;
    setSending(true);
    setError("");
    const whatsapp = window.open("about:blank", "_blank");
    if (whatsapp) whatsapp.opener = null;
    try {
      key.current ||= randomKey();
      const result = await api<Receipt>("/delivery/orders", "POST", {
        key: key.current, name: form.get("name"), phone: form.get("phone"), type,
        method: selectedMethod, address: type === "delivery" ? address : null,
        change: change ? cents(change) : null, expected_total: total,
        items: items.map(item => ({ product_id: Number(item.item.id), qty: item.quantidade,
          extras: item.extras, note: item.observacao })),
      });
      whatsapp?.location.replace(whatsappLink(result, company));
      setReceipt(result);
      setCart([]);
      window.scrollTo(0, 0);
    } catch (failure) {
      whatsapp?.close();
      setError((failure as Error).message);
      menu.refresh();
    } finally {
      setSending(false);
      busy.current = false;
    }
  }

  return <main className="mx-auto min-h-screen max-w-[420px] bg-[#FAFAFA]">
    {receipt ? <section className="space-y-4 p-4">
      <Marca settings={settings} className="w-28" />
      <div className="panel space-y-3">
        <h1 className="text-2xl font-extrabold">Pedido #{receipt.code} registrado</h1>
        <p className="text-sm text-muted-foreground">Envie a mensagem no WhatsApp para combinar a confirmação e o pagamento.</p>
        <a href={whatsappLink(receipt, company)} target="_blank" rel="noopener noreferrer" className="action block text-center">Abrir WhatsApp</a>
      </div>
      <button type="button" className="secondary w-full" onClick={() => {
        setReceipt(undefined);
        key.current = "";
        changePage(false);
      }}>Voltar ao cardápio</button>
    </section> : checkout ? <div className="space-y-4 p-4">
      <button type="button" className="secondary" onClick={() => changePage(false)}>Voltar ao cardápio</button>
      <h1 className="text-2xl font-extrabold">Finalizar pedido</h1>
      <Notice message={error || menu.error || (!open ? "O delivery está fechado agora." : undefined)} />
      <form onSubmit={send} className="space-y-4">
        <div className="panel space-y-3">
          <Field label="Nome"><input name="name" autoComplete="name" required maxLength={100} /></Field>
          <Field label="Telefone / WhatsApp com DDD"><input name="phone" type="tel" autoComplete="tel" required maxLength={40} /></Field>
          <Field label="Tipo de entrega"><select value={type} onChange={event => setType(event.target.value === "pickup" ? "pickup" : "delivery")}>
            <option value="delivery">Entrega</option><option value="pickup">Retirada no balcão</option>
          </select></Field>
          <fieldset hidden={type !== "delivery"} disabled={type !== "delivery"} className="grid grid-cols-3 gap-2">
            <div className="col-span-2"><Field label="Rua"><input name="street" autoComplete="address-line1" required maxLength={120} /></Field></div>
            <Field label="Número"><input name="number" required maxLength={20} /></Field>
            <div className="col-span-3"><Field label="Bairro"><input name="district" required maxLength={80} /></Field></div>
            <div className="col-span-3"><Field label="Complemento ou referência"><input name="reference" maxLength={150} /></Field></div>
          </fieldset>
          <Field label="Forma de pagamento"><select value={selectedMethod} onChange={event => setMethod(event.target.value)}>
            {settings.methods.map(option => <option key={option} value={option}>{methodLabel(option)}</option>)}
          </select></Field>
          {selectedMethod === "Dinheiro" && <Field label="Precisa de troco para quanto? (opcional)">
            <input type="number" name="change" step="0.01" min={(total / 100).toFixed(2)} />
          </Field>}
        </div>
        <div className="panel space-y-3">
          <h2 className="font-bold">Resumo do pedido</h2>
          {items.map(entry => <div key={entry.id} className="border-b border-border pb-2 text-sm">
            <div className="flex justify-between gap-2"><strong>{entry.quantidade}× {entry.item.nome}</strong><span className="shrink-0">{currency(cents(String(entry.item.preco)) * entry.quantidade)}</span></div>
            {entry.extras.length > 0 && <p>Adicionais: {entry.extras.join(", ")}</p>}
            {entry.observacao && <p>Observação: {entry.observacao}</p>}
            {entry.unavailable && <p className="text-red-800">Item ou adicional indisponível. Edite ou remova para continuar.</p>}
            <div className="mt-1 flex gap-3">
              {productMap.has(entry.item.id) && <button type="button" className="text-primary underline" onClick={() =>
                setSelected({ item: entry.item, edit: { ...entry, extras: entry.extras.filter(value => entry.item.extras?.includes(value)) } })}>Editar</button>}
              <button type="button" className="text-muted-foreground underline" onClick={() =>
                setCart(previous => previous.filter(line => line.id !== entry.id))}>Remover</button>
            </div>
          </div>)}
          {!items.length && <p>Seu carrinho está vazio.</p>}
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{currency(subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Taxa de entrega</dt><dd>{currency(fee)}</dd></div>
            <div className="flex justify-between text-lg font-extrabold"><dt>Total</dt><dd>{currency(total)}</dd></div>
          </dl>
          {minimum && <p className="text-sm text-red-800">Pedido mínimo: {currency(config.minimum)} em itens.</p>}
        </div>
        <button className="action w-full" disabled={sending || !open || !count || unavailable || minimum}>
          {sending ? "Registrando pedido…" : "Enviar pedido no WhatsApp"}
        </button>
      </form>
    </div> : <Cardapio mesa="" deliveryMode blocked={!open} settings={settings} itens={products}
      categorias={menu.data?.categories.map(category => category.name) ?? []} comanda={items}
      totalItems={count} totalValue={subtotal / 100} accountTotal={null}
      onSelectItem={item => setSelected({ item })} onVerComanda={() => changePage(true)} />}
    <dialog ref={dialog} onCancel={() => setSelected(undefined)} aria-label="Detalhes do produto"
      className="fixed m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-[420px] overflow-auto rounded-2xl bg-white shadow-xl backdrop:bg-black/55">
      {selected && <ItemDetalhe key={selected.edit?.id ?? selected.item.id} inDialog item={selected.item}
        editingEntry={selected.edit ?? null} onBack={() => setSelected(undefined)} onAdd={entry => {
          setCart(previous => selected.edit ? previous.map(line => line.id === entry.id ? entry : line) : [...previous, entry]);
          setSelected(undefined);
        }} />}
    </dialog>
  </main>;
}
