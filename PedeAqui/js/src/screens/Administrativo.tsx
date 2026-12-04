import { assetPath } from "../api";
import { useState, type FormEvent } from "react";
import { api, deliveryUrl, cents, currency, dateTime, useApi, type Category, type Detail, type Menu, type Order, type Product, type Settings, type User } from "../api";
import { Field, Notice, useAction, type Tab } from "./Equipe";
import { DeliveryDetails, tableLabel } from "./Comandas";

export default function Administrativo({ tab, settings, refreshSettings }: { tab: Tab; settings?: Settings; refreshSettings: () => void }) {
  switch (tab) {
    case "Financeiro": return <Financeiro />;
    case "Cardápio": return <Catalogo refreshMenu={refreshSettings} />;
    case "Histórico": return <Historico />;
    case "Caixa": return <Caixa />;
    case "Equipe": return <Usuarios />;
    case "Configurações": return settings ? <Configuracoes settings={settings} refresh={refreshSettings} /> : <p>Carregando configurações…</p>;
    default: return null;
  }
}

const today = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date());
function range(period: string) {
  const end = today();
  const date = new Date(end + "T12:00:00Z");
  if (period === "Semana") date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  if (period === "Mês") date.setUTCDate(1);
  return { start: date.toISOString().slice(0, 10), end };
}
type Finance = { revenue: number; count: number; methods: { method: string; total: number }[]; sales: { day: string; total: number }[]; ranking: { name: string; qty: number }[] };
function Financeiro() {
  const [period, setPeriod] = useState("Hoje");
  const [custom, setCustom] = useState(range("Hoje"));
  const dates = period === "Personalizado" ? custom : range(period);
  const report = useApi<Finance>(dates.start && dates.end && dates.start <= dates.end ? "/admin/dashboard?" + new URLSearchParams(dates) : "", 2500);
  const data = report.data;
  const max = Math.max(1, ...(data?.sales.map(sale => sale.total) ?? []));
  return <div className="space-y-4">
    <h1>Dashboard financeiro</h1>
    <div className="flex flex-wrap gap-2">{["Hoje", "Semana", "Mês", "Personalizado"].map(option =>
      <button className={option === period ? "action" : "secondary"} key={option} onClick={() => setPeriod(option)}>{option}</button>)}</div>
    {period === "Personalizado" && <Dates dates={custom} setDates={setCustom} />}
    <Notice message={report.error || (dates.start > dates.end ? "A data inicial deve vir antes da data final." : "")} />
    {data && <>
      <div className="grid gap-3 sm:grid-cols-3">
        <Metric title="Faturamento total" value={currency(data.revenue)} />
        <Metric title="Comandas fechadas" value={String(data.count)} />
        <Metric title="Ticket médio" value={currency(data.count ? Math.round(data.revenue / data.count) : 0)} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="panel space-y-3"><h2>Total por forma de pagamento</h2>
          {data.methods.length === 0 && <p>Sem pagamentos no período.</p>}
          {data.methods.map(row => <p className="flex justify-between gap-2" key={row.method}>{row.method}<strong>{currency(row.total)}</strong></p>)}
        </section>
        <section className="panel space-y-3"><h2>Produtos mais vendidos</h2>
          {data.ranking.length === 0 && <p>Sem produtos vendidos no período.</p>}
          <ol className="list-decimal pl-5">{data.ranking.map(row => <li key={row.name}><div className="flex justify-between gap-2">{row.name}<strong>{row.qty}</strong></div></li>)}</ol>
        </section>
      </div>
      <section className="panel space-y-3"><h2>Evolução de vendas</h2>
        {data.sales.length === 0 && <p>Sem vendas no período.</p>}
        {data.sales.map(sale => <div className="grid grid-cols-[5.5rem_1fr_auto] gap-2 items-center text-sm" key={sale.day}>
          <span>{sale.day.split("-").reverse().join("/")}</span>
          <div className="bg-muted rounded-full h-4 overflow-hidden" aria-hidden="true"><div className="bg-primary h-full rounded-full" style={{ width: (sale.total / max * 100) + "%" }} /></div>
          <strong>{currency(sale.total)}</strong>
        </div>)}
      </section>
    </>}
  </div>;
}

function Dates({ dates, setDates }: { dates: { start: string; end: string }; setDates: (value: { start: string; end: string }) => void }) {
  return <div className="flex flex-wrap gap-3">
    <Field label="Data inicial"><input type="date" value={dates.start} onChange={e => setDates({ ...dates, start: e.target.value })} /></Field>
    <Field label="Data final"><input type="date" value={dates.end} onChange={e => setDates({ ...dates, end: e.target.value })} /></Field>
  </div>;
}

function Metric({ title, value }: { title: string; value: string }) {
  return <div className="panel"><p className="text-sm text-muted-foreground">{title}</p><p className="text-2xl font-extrabold text-primary">{value}</p></div>;
}

function Catalogo({ refreshMenu }: { refreshMenu: () => void }) {
  const catalog = useApi<Pick<Menu, "categories" | "products">>("/admin/catalog");
  const action = useAction();
  const [kind, setKind] = useState<"categories" | "products">("products");
  const [editing, setEditing] = useState<Category | Product | "new">();
  const [deleting, setDeleting] = useState<Category | Product>();
  const row = editing === "new" ? undefined : editing;
  const product = kind === "products" ? row as Product | undefined : undefined;
  const base = "/admin/catalog/" + kind;
  const changed = () => { catalog.refresh(); refreshMenu(); };
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const data = {
      name: form.get("name"), active: form.has("active"), position: Number(form.get("position")),
      ...(kind === "products" ? { category: Number(form.get("category")), description: form.get("description"),
        price: cents(String(form.get("price"))), image: form.get("image"),
        extras: String(form.get("extras")).split("\n").map(value => value.trim()).filter(Boolean) } : {}),
    };
    void action.run(() => api(row ? base + "/" + row.id : base, row ? "PUT" : "POST", data), () => { changed(); setEditing(undefined); });
  }
  return <div className="space-y-4">
    <h1>Gestão do cardápio</h1>
    <div className="flex flex-wrap gap-2">
      {(["products", "categories"] as const).map(option => <button key={option} className={kind === option ? "action" : "secondary"} onClick={() => {
        setKind(option); setEditing(undefined); setDeleting(undefined);
      }}>{option === "products" ? "Produtos" : "Categorias"}</button>)}
      <button className="secondary" onClick={() => setEditing("new")}>{kind === "products" ? "Novo produto" : "Nova categoria"}</button>
    </div>
    <Notice message={action.error || catalog.error} />
    {editing && <form className="panel grid gap-3 sm:grid-cols-2" key={kind + String(editing === "new" ? "new" : editing.id)} onSubmit={save}>
      <Field label="Nome"><input name="name" required defaultValue={row?.name} /></Field>
      <Field label="Ordem"><input name="position" type="number" min="0" required defaultValue={row?.position ?? 0} /></Field>
      {kind === "products" && <>
        <Field label="Categoria"><select name="category" required defaultValue={product?.category ?? ""}>
          <option value="">Selecione</option>{catalog.data?.categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select></Field>
        <Field label="Preço (R$)"><input name="price" type="number" min="0" step="0.01" required defaultValue={product && product.price / 100} /></Field>
        <Field label="Descrição"><textarea name="description" defaultValue={product?.description} /></Field>
        <Field label="URL da foto"><input name="image" defaultValue={product?.image} /></Field>
        <Field label="Adicionais (um por linha)"><textarea name="extras" defaultValue={product?.extras.join("\n")} /></Field>
      </>}
      <label className="flex gap-2 items-center"><input type="checkbox" name="active" defaultChecked={row ? Boolean(row.active) : true} />Ativo</label>
      <div className="flex gap-2"><button className="action" disabled={action.busy}>Salvar</button>
        <button className="secondary" type="button" onClick={() => setEditing(undefined)}>Cancelar edição</button></div>
    </form>}
    {deleting && <div className="panel flex flex-wrap gap-3 items-center">
      <p>Excluir {deleting.name}? {kind === "categories" && "Os produtos desta categoria também serão excluídos do cardápio."}</p>
      <button className="action" disabled={action.busy} onClick={() => void action.run(() => api(base + "/" + deleting.id, "DELETE"), () => {
        changed(); setDeleting(undefined); setEditing(undefined);
      })}>Confirmar exclusão</button><button className="secondary" onClick={() => setDeleting(undefined)}>Voltar</button>
    </div>}
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {catalog.data?.[kind].map(item => <article key={item.id} className="panel space-y-2">
        <div className="flex gap-3">
          {"image" in item && item.image && <img src={assetPath(item.image)} alt="" className="w-14 h-14 rounded-xl object-cover" />}
          <div><h2>{item.name}</h2><p className="text-sm text-muted-foreground">
            {"price" in item ? item.category_name + " · " + currency(item.price) : "Ordem " + item.position}
            {" · "}{item.active ? "Ativo" : kind === "products" ? "Esgotado" : "Inativa"}
          </p></div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="secondary" onClick={() => setEditing(item)}>Editar</button>
          <button className="secondary" disabled={action.busy} onClick={() =>
            void action.run(() => api(base + "/" + item.id, "PUT", { ...item, active: !item.active }), changed)}>
            {item.active ? "Desativar" : "Ativar"}</button>
          <button className="secondary" onClick={() => setDeleting(item)}>Excluir</button>
        </div>
      </article>)}
    </div>
    {catalog.data?.[kind].length === 0 && <p>Nenhum cadastro encontrado.</p>}
  </div>;
}

function Historico() {
  const [archived, setArchived] = useState(false);
  const [marked, setMarked] = useState<Set<number>>(() => new Set());
  const [confirming, setConfirming] = useState<"archive" | "restore" | "delete">();
  const [feedback, setFeedback] = useState("");
  const action = useAction();
  const list = useApi<Order[]>("/orders?history=1" + (archived ? "&archived=1" : ""), 2500);
  const [search, setSearch] = useState("");
  const [dates, setDates] = useState({ start: "", end: "" });
  const [selected, setSelected] = useState<number>();
  const detail = useApi<Detail>(selected ? "/orders/" + selected : "");
  const filtered = list.data?.filter(order => {
    const day = order.ended?.slice(0, 10) ?? "";
    return (!dates.start || day >= dates.start) && (!dates.end || day <= dates.end) &&
      [order.customer, order.table_name, order.code].some(value => value.toLowerCase().includes(search.trim().toLowerCase()));
  });
  const visibleIds = (filtered ?? []).map(order => order.id);
  const selection = visibleIds.filter(id => marked.has(id));
  const allVisible = visibleIds.length > 0 && selection.length === visibleIds.length;

  function updateHistory() {
    if (!confirming) return;
    setFeedback("");
    void action.run(async () => {
      const { count } = await api<{ count: number }>("/admin/history", "POST", { action: confirming, ids: selection });
      const verb = { archive: "arquivadas", restore: "restauradas", delete: "excluídas" }[confirming];
      setFeedback(`Comandas ${verb}: ${count}.`);
    }, () => {
      setConfirming(undefined);
      setMarked(new Set());
      setSelected(undefined);
      list.refresh();
    });
  }

  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1>Histórico de comandas</h1>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="secondary" disabled={action.busy} onClick={() => {
          setArchived(!archived);
          setMarked(new Set());
          setSelected(undefined);
          setConfirming(undefined);
          setFeedback("");
        }}>{archived ? "Voltar ao histórico" : "Ver arquivadas"}</button>
        <button type="button" className="secondary" disabled={action.busy || (archived ? !list.data?.length : !selection.length)}
          onClick={() => setConfirming(archived ? "restore" : "archive")}>{archived ? "Restaurar arquivadas" : "Arquivar selecionadas"}</button>
        <button type="button" className="rounded-xl bg-red-700 px-3 py-2 text-sm font-bold text-white hover:bg-red-800 disabled:opacity-70"
          disabled={action.busy || !selection.length} onClick={() => setConfirming("delete")}>Excluir selecionadas</button>
      </div>
    </div>
    {confirming && <div className="panel space-y-3">
      <p>{confirming === "restore" ? "Restaurar todas as comandas arquivadas à lista do histórico?"
        : confirming === "delete"
          ? `Excluir definitivamente ${selection.length} comanda(s)? Os itens e pagamentos vinculados serão apagados, e o total de vendas será recalculado.`
          : `Arquivar ${selection.length} comanda(s)? Os valores continuam no financeiro.`}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button"
          className={confirming === "delete" ? "rounded-xl bg-red-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-800 disabled:opacity-70" : "action"}
          disabled={action.busy || (confirming !== "restore" && !selection.length)} onClick={updateHistory}>
          {confirming === "restore" ? "Confirmar restauração" : confirming === "delete" ? "Confirmar exclusão" : "Confirmar arquivamento"}
        </button>
        <button type="button" className="secondary" disabled={action.busy} onClick={() => setConfirming(undefined)}>Cancelar</button>
      </div>
    </div>}
    {feedback && <p role="status" className="rounded-xl bg-green-50 p-3 text-sm font-semibold text-green-800">{feedback}</p>}
    <Notice message={action.error || list.error || detail.error} />
    <Field label="Buscar por cliente, mesa ou código"><input type="search" value={search} disabled={Boolean(confirming)} onChange={e => setSearch(e.target.value)} /></Field>
    <fieldset disabled={Boolean(confirming)}><Dates dates={dates} setDates={setDates} /></fieldset>
    {detail.data && <article className="panel space-y-2">
      <div className="flex justify-between gap-3"><h2>Comanda #{detail.data.code}</h2><button className="secondary" onClick={() => setSelected(undefined)}>Fechar detalhes</button></div>
      <p>{detail.data.customer} · {tableLabel(detail.data.table_name)} · {detail.data.people} pessoa(s)</p>
      {detail.data.note && <p>{detail.data.note}</p>}
      {detail.data.delivery && <DeliveryDetails info={detail.data.delivery} />}
      <ul>{detail.data.items.map(line => <li key={line.id}>{line.qty}× {line.name} · {currency(line.price * line.qty)}
        {line.cancelled ? " · Cancelado" : line.delivered_at ? " · Entregue" : ""}{[...line.extras, line.note].filter(Boolean).map(text => " · " + text).join("")}</li>)}</ul>
      {detail.data.status === "PAGA" && <>
        <p>Subtotal {currency(detail.data.subtotal ?? 0)} · Serviço {currency(detail.data.service ?? 0)} · Desconto {currency(detail.data.discount ?? 0)}</p>
        <strong>Total {currency(detail.data.total ?? 0)}</strong>
        <ul>{detail.data.payments.map((payment, index) => <li key={index}>{payment.method} · {currency(payment.amount)}</li>)}</ul>
      </>}
    </article>}
    {visibleIds.length > 0 && <div className="flex flex-wrap items-center gap-3 text-sm">
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={allVisible} disabled={action.busy || Boolean(confirming)}
          onChange={event => setMarked(event.target.checked ? new Set(visibleIds) : new Set())} />
        Selecionar todas as visíveis
      </label>
      <span className="text-muted-foreground">Selecionadas: {selection.length}</span>
    </div>}
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {filtered?.map(order => <article className="panel flex items-start gap-3" key={order.id}>
        <input type="checkbox" className="mt-1" aria-label={`Selecionar comanda #${order.code}`}
          checked={marked.has(order.id)} disabled={action.busy || Boolean(confirming)}
          onChange={event => {
            const next = new Set(marked);
            if (event.target.checked) next.add(order.id);
            else next.delete(order.id);
            setMarked(next);
          }} />
        <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setSelected(order.id)}>
        <strong>#{order.code} · {tableLabel(order.table_name)}</strong>
        <p>{order.customer} · {order.status === "PAGA" ? "Fechada e paga" : "Cancelada"}</p>
        <p className="text-sm text-muted-foreground">{order.ended && dateTime(order.ended)}</p>
        {order.total !== null && <p className="text-primary font-bold">{currency(order.total)}</p>}
        </button>
      </article>)}
    </div>
    {filtered?.length === 0 && <p>Nenhuma comanda encontrada.</p>}
  </div>;
}

interface Shift { id: number; opened: string; ended: string | null; opening: number; counted: number | null; expected: number | null; balance: number }
function Caixa() {
  const cash = useApi<Shift[]>("/admin/cash", 2500);
  const action = useAction();
  const current = cash.data?.find(shift => !shift.ended);
  return <div className="space-y-4">
    <h1>Fechamento de caixa</h1>
    <Notice message={cash.error || action.error} />
    {cash.data && <form key={current?.id ?? "closed"} className="panel space-y-3" onSubmit={event => {
      event.preventDefault();
      const form = event.currentTarget;
      const value = cents(String(new FormData(form).get("value")));
      void action.run(() => api("/admin/cash", "POST", { action: current ? "close" : "open", value }), () => { form.reset(); cash.refresh(); });
    }}>
      <h2>{current ? "Caixa aberto" : "Caixa fechado"}</h2>
      {current && <p>Saldo esperado em dinheiro <strong>{currency(current.balance)}</strong></p>}
      <Field label={current ? "Dinheiro conferido (R$)" : "Fundo de caixa (R$)"}><input name="value" type="number" step="0.01" min="0" required /></Field>
      <button className="action" disabled={action.busy}>{current ? "Fechar caixa" : "Abrir caixa"}</button>
    </form>}
    <h2>Histórico de caixa</h2>
    {cash.data?.filter(shift => shift.ended).map(shift => <article key={shift.id} className="panel">
      <p>{dateTime(shift.opened)} – {dateTime(shift.ended!)}</p>
      <p>Abertura {currency(shift.opening)} · Esperado {currency(shift.expected ?? 0)} · Conferido {currency(shift.counted ?? 0)}</p>
      <strong>Diferença {currency((shift.counted ?? 0) - (shift.expected ?? 0))}</strong>
    </article>)}
    {cash.data?.every(shift => !shift.ended) && <p>Nenhum caixa fechado.</p>}
  </div>;
}

function Usuarios() {
  const records = useApi<User[]>("/admin/users");
  const action = useAction();
  const [editing, setEditing] = useState<User | "new">();
  const row = editing === "new" ? undefined : editing;
  return <div className="space-y-4">
    <div className="flex justify-between gap-3 items-center"><h1>Equipe e permissões</h1><button className="action" onClick={() => setEditing("new")}>Novo usuário</button></div>
    <Notice message={records.error || action.error} />
    {editing && <form key={row?.id ?? "new"} className="panel grid gap-3 sm:grid-cols-2" onSubmit={event => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      void action.run(() => api(row ? "/admin/users/" + row.id : "/admin/users", row ? "PUT" : "POST",
        { ...Object.fromEntries(form), active: form.has("active") }), () => { records.refresh(); setEditing(undefined); });
    }}>
      <Field label="Nome"><input name="name" required defaultValue={row?.name} /></Field>
      <Field label="E-mail"><input name="email" type="email" required defaultValue={row?.email} /></Field>
      <Field label={row ? "Nova senha (opcional)" : "Senha"}><input name="password" type="password" autoComplete="new-password" minLength={8} required={!row} /></Field>
      <Field label="Função"><select name="role" defaultValue={row?.role ?? "staff"}><option value="staff">Atendente/Garçom</option><option value="admin">Administrador</option></select></Field>
      <label className="flex items-center gap-2"><input name="active" type="checkbox" defaultChecked={row ? Boolean(row.active) : true} />Conta ativa</label>
      <div className="flex gap-2"><button className="action" disabled={action.busy}>Salvar</button><button className="secondary" type="button" onClick={() => setEditing(undefined)}>Cancelar</button></div>
    </form>}
    {records.data?.map(user => <article className="panel flex justify-between items-center gap-3" key={user.id}>
      <div><strong>{user.name}</strong><p className="text-sm text-muted-foreground">{user.email} · {user.role === "admin" ? "Administrador" : "Atendente/Garçom"} · {user.active ? "Ativo" : "Inativo"}</p></div>
      <button className="secondary" onClick={() => setEditing(user)}>Editar</button>
    </article>)}
  </div>;
}

function Configuracoes({ settings, refresh }: { settings: Settings; refresh: () => void }) {
  const action = useAction();
  const [saved, setSaved] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState("");
  const [open, setOpen] = useState(settings.delivery_config.open);
  const link = deliveryUrl();

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setCopyFeedback("Link copiado.");
    } catch {
      setCopyFeedback("Selecione o endereço acima para copiar.");
    }
  }
  return <div className="space-y-4"><h1>Configurações da empresa</h1>
    <Notice message={action.error} />
    <form className="panel space-y-4" onSubmit={event => {
      event.preventDefault();
      setSaved(false);
      const form = new FormData(event.currentTarget);
      void action.run(() => api("/admin/settings", "PUT", { name: form.get("name"), logo: form.get("logo"),
        service: cents(String(form.get("service"))), prep_minutes: Number(form.get("prep_minutes")), methods: form.getAll("methods"),
        delivery_config: { whatsapp: form.get("whatsapp"), fee: cents(String(form.get("delivery_fee"))),
          minimum: cents(String(form.get("delivery_minimum"))), open, hours: form.get("delivery_hours") },
      }), () => { refresh(); setSaved(true); });
    }}>
      <Field label="Nome do estabelecimento"><input name="name" required defaultValue={settings.name} /></Field>
      <Field label="URL do logo"><input name="logo" defaultValue={settings.logo} /></Field>
      <Field label="Taxa de serviço (%)"><input name="service" type="number" required min="0" max="100" step="0.01" defaultValue={settings.service / 100} /></Field>
      <Field label="Previsão de preparo (minutos)"><input name="prep_minutes" type="number" required min="1" max="180" defaultValue={settings.prep_minutes} /></Field>
      <fieldset className="space-y-2"><legend className="font-semibold">Formas de pagamento aceitas</legend>
        {["Pix", "Dinheiro", "Crédito", "Débito"].map(method => <label key={method} className="flex items-center gap-2">
          <input type="checkbox" name="methods" value={method} defaultChecked={settings.methods.includes(method)} />{method}
        </label>)}
      </fieldset>
      <fieldset className="space-y-3 border-t border-border pt-4">
        <legend className="font-bold">Delivery</legend>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={open} onChange={event => setOpen(event.target.checked)} />
          {open ? "Loja aberta para delivery" : "Loja fechada para delivery"}
        </label>
        <Field label="WhatsApp da empresa com DDD"><input name="whatsapp" type="tel" maxLength={40} required={open}
          placeholder="(00) 90000-0000" defaultValue={settings.delivery_config.whatsapp} /></Field>
        <Field label="Horário de atendimento (opcional)"><input name="delivery_hours" maxLength={150}
          placeholder="Ex.: terça a domingo, das 18h às 22h" defaultValue={settings.delivery_config.hours} /></Field>
        <Field label="Taxa fixa de entrega (R$)"><input name="delivery_fee" type="number" min="0" max="100000" step="0.01"
          defaultValue={settings.delivery_config.fee / 100} /></Field>
        <Field label="Valor mínimo de pedido (R$)"><input name="delivery_minimum" type="number" min="0" max="100000" step="0.01"
          defaultValue={settings.delivery_config.minimum / 100} /></Field>
        <Field label="Link público do cardápio delivery"><input readOnly value={link} onFocus={event => event.currentTarget.select()} /></Field>
        <button type="button" className="secondary" onClick={() => void copyLink()}>Copiar link do cardápio</button>
        {copyFeedback && <p role="status" className="text-sm">{copyFeedback}</p>}
      </fieldset>
      <button className="action" disabled={action.busy}>Salvar configurações</button>
      {saved && <p role="status">Configurações salvas.</p>}
    </form>
  </div>;
}
