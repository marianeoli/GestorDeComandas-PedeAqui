import { useEffect, useRef, useState } from "react";
import { api, type Batch, type Settings, type Stage, type User, useApi } from "../api";

type OrderStatus = Stage;
interface KitchenBatch extends Batch { code: string; order_id: number; customer_name: string | null; is_delivery: number }
interface Order extends KitchenBatch { mesa: string; createdAt: Date }

export default function PainelGestao({ user, openOrder }: { user: User; openOrder: (id: number) => void }) {
  const kitchen = useApi<{ batches: KitchenBatch[]; settings: Settings }>("/kitchen", 1500);
  const [error, setError] = useState("");
  const audio = useRef<AudioContext | null>(null);
  const known = useRef(new Set<number>());
  const orders: Order[] = (kitchen.data?.batches ?? []).map(batch => ({
    ...batch, mesa: batch.table_name, createdAt: new Date(batch.created),
  }));
  const [filter, setFilter] = useState<"all" | OrderStatus>("all");
  const [sound, setSound] = useState(false);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!kitchen.data) return;
    const hasNew = kitchen.data.batches.some(batch => batch.status === "new" && !known.current.has(batch.id));
    known.current = new Set(kitchen.data.batches.map(batch => batch.id));
    if (sound && hasNew && audio.current?.state === "running") {
      const tone = audio.current.createOscillator();
      const level = audio.current.createGain();
      level.gain.value = 0.08;
      tone.frequency.value = 660;
      tone.connect(level).connect(audio.current.destination);
      tone.start();
      tone.stop(audio.current.currentTime + 0.18);
    }
  }, [sound, kitchen.data]);

  useEffect(() => () => { if (audio.current) void audio.current.close(); }, []);

  const elapsed = (order: Order) => Math.max(0, Math.floor(((order.delivered_at ? Date.parse(order.delivered_at) : now) - order.createdAt.getTime()) / 1000));

  const elapsedStr = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}m ${String(s).padStart(2, "0")}s`;
  };

  async function move(id: number, status: OrderStatus | "delivery") {
    setError("");
    try {
      if (status === "delivery") await api("/kitchen/" + id + "/delivery", "POST");
      else await api("/kitchen/" + id, "PATCH", { status });
      kitchen.refresh();
    } catch (failure) {
      setError((failure as Error).message);
    }
  }

  const filtered = (status: OrderStatus) =>
    orders.filter((o) => o.status === status && (filter === "all" || filter === status));

  const filters: { key: "all" | OrderStatus; label: string; count: number }[] = [
    { key: "all", label: "Todos", count: orders.length },
    { key: "new", label: "Pendentes", count: orders.filter((o) => o.status === "new").length },
    { key: "prep", label: "Em Produção", count: orders.filter((o) => o.status === "prep").length },
    { key: "done", label: "Finalizados", count: orders.filter((o) => o.status === "done").length },
  ];

  const statusColors = {
    new: { bg: "bg-blue-50", border: "border-blue-200", badge: "bg-blue-500", text: "text-blue-700" },
    prep: { bg: "bg-amber-50", border: "border-amber-200", badge: "bg-amber-500", text: "text-amber-700" },
    done: { bg: "bg-green-50", border: "border-green-200", badge: "bg-green-500", text: "text-green-700" },
  };

  const cols: { status: OrderStatus; title: string; action: string; actionTarget: OrderStatus | "remove"; emptyMsg: string }[] = [
    { status: "new", title: "Novos Pedidos", action: "Iniciar Preparo", actionTarget: "prep", emptyMsg: "Sem novos pedidos" },
    { status: "prep", title: "Em Preparo", action: "Marcar como Pronto", actionTarget: "done", emptyMsg: "Nenhum pedido em produção" },
    { status: "done", title: "Prontos / Entregues", action: "Encerrar Comanda", actionTarget: "remove", emptyMsg: "Nenhum pedido concluído" },
  ];

  return (
    <div className="min-h-screen bg-[#F3F3F1]">
      {/* Top bar */}
      <div className="bg-white border-b border-[#E8E8E5] px-6 py-3 flex flex-wrap gap-3 items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#E05326] flex items-center justify-center">
            <span className="text-white font-bold text-base">{kitchen.data?.settings.name[0]}</span>
          </div>
          <div>
            <p className="font-extrabold text-[#1A1A1A] text-base leading-tight">{kitchen.data?.settings.name}</p>
            <p className="text-[#737370] text-xs">Painel de Gestão — Cozinha</p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          {/* Filters */}
          <div className="flex gap-1 bg-[#F3F3F1] rounded-xl p-1">
            {filters.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all ${
                  filter === f.key ? "bg-white text-[#1A1A1A] shadow-sm" : "text-[#737370] hover:text-[#1A1A1A]"
                }`}
              >
                {f.label}
                <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${
                  filter === f.key ? "bg-[#E05326] text-white" : "bg-[#E8E8E5] text-[#737370]"
                }`}>
                  {f.count}
                </span>
              </button>
            ))}
          </div>

          {/* User & sound */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                if (!sound) {
                  audio.current ??= new AudioContext();
                  void audio.current.resume();
                }
                setSound(!sound);
              }}
              title={sound ? "Silenciar notificações" : "Ativar notificações"}
              className={`w-9 h-9 rounded-xl flex items-center justify-center border transition-colors ${
                sound ? "bg-[#E05326]/10 border-[#E05326]/30 text-[#E05326]" : "bg-[#F3F3F1] border-[#E8E8E5] text-[#737370]"
              }`}
            >
              <span className="text-lg">{sound ? "🔔" : "🔕"}</span>
            </button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-[#1A1A1A] flex items-center justify-center">
                <span className="text-white text-xs font-bold">{user.name.split(" ").slice(0, 2).map(part => part[0]).join("")}</span>
              </div>
              <span className="text-[#1A1A1A] text-sm font-semibold hidden lg:block">{user.name}</span>
            </div>
          </div>
        </div>
      </div>

      {(error || kitchen.error) && <p role="alert" className="p-4 text-red-800">{error || kitchen.error}</p>}
      {/* Kanban board */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-6">
        {cols.map((col) => {
          const colOrders = filtered(col.status);
          const c = statusColors[col.status];
          return (
            <div key={col.status} className="flex flex-col min-h-0">
              {/* Column header */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className={`w-2.5 h-2.5 rounded-full ${c.badge}`} />
                  <h2 className="font-bold text-[#1A1A1A] text-sm">{col.title}</h2>
                </div>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${c.badge} text-white`}>
                  {colOrders.length}
                </span>
              </div>

              {/* Cards */}
              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                {colOrders.length === 0 && (
                  <div className="text-center py-10 text-[#737370] text-sm">
                    <div className="text-3xl mb-2">✓</div>
                    {col.emptyMsg}
                  </div>
                )}
                {colOrders.map((order) => {
                  const secs = elapsed(order);
                  const isLate = secs >= (kitchen.data?.settings.prep_minutes ?? 15) * 60 && col.status !== "done";
                  return (
                    <div
                      key={order.id}
                      className={`bg-white rounded-2xl border-2 shadow-sm transition-all ${
                        isLate ? "border-red-300 shadow-red-100" : `${c.border}`
                      }`}
                    >
                      {/* Card header */}
                      <div className={`px-4 py-3 rounded-t-xl flex items-center justify-between ${c.bg}`}>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-2xl text-[#1A1A1A]">
                            {order.mesa}
                          </span>
                          <div>
                            <p className="text-[#737370] text-xs font-medium">{order.is_delivery ? "Delivery" : "Mesa"}</p>
                            <p className="text-[#737370] text-xs">#{order.code}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={`font-bold text-sm font-mono ${isLate ? "text-red-600" : c.text}`}>
                            {elapsedStr(secs)}
                          </p>
                          {isLate && (
                            <span className="text-xs font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded-full">
                              ⚠ Atrasado
                            </span>
                          )}
                        </div>
                      </div>

                      {order.customer_name && <p className="px-4 pt-3 text-sm font-bold text-[#1A1A1A]">{order.customer_name}</p>}

                      {/* Items */}
                      <div className="px-4 py-3 space-y-1.5">
                        {order.items.map((item, i) => (
                          <div key={i}>
                            <p className="text-[#1A1A1A] text-sm font-semibold">
                              <span className="text-[#E05326] font-bold">{item.qty}×</span> {item.name}
                            </p>
                            {(item.note || item.extras.length > 0) && (
                              <p className="text-amber-700 text-xs mt-0.5 bg-amber-50 rounded-lg px-2.5 py-1 font-medium">
                                ⚠ {[...item.extras, item.note].filter(Boolean).join(" · ")}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Action */}
                      <div className="px-4 pb-4 space-y-2">
                        {col.status === "done" && (order.delivered_at
                          ? <p className="rounded-lg bg-green-50 p-2 text-sm font-semibold text-green-800">
                              Entregue · {order.delivered_by === "customer" ? "confirmado pelo cliente" : "confirmado pela equipe"}
                            </p>
                          : <button type="button" className="w-full rounded-xl bg-green-700 py-2.5 text-sm font-bold text-white"
                              onClick={() => void move(order.id, "delivery")}>Confirmar entrega</button>)}
                        <button
                          onClick={() => {
                            if (col.actionTarget === "remove") openOrder(order.order_id);
                            else move(order.id, col.actionTarget);
                          }}
                          className={`w-full py-2.5 rounded-xl font-bold text-sm transition-all active:scale-[0.98] ${
                            col.status === "new"
                              ? "bg-blue-500 text-white hover:bg-blue-600"
                              : col.status === "prep"
                              ? "bg-green-500 text-white hover:bg-green-600"
                              : "bg-[#F3F3F1] text-[#737370] hover:bg-[#E8E8E5]"
                          }`}
                        >
                          {col.action}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
