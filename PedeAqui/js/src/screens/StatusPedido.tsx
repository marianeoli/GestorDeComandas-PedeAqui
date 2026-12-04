import BarraComanda from "./BarraComanda";
import Marca from "../Marca";
import { useEffect, useState } from "react";
import { ItemComanda } from "../App";
import type { Delivery, Settings } from "../api";

interface Props {
  mesa: string;
  created: string;
  status: StatusStep;
  settings: Settings;
  encerramento?: string;
  delivery: Delivery;
  confirmingDelivery: boolean;
  onConfirmDelivery?: () => void;
  comanda: ItemComanda[];
  onNovoPedido: () => void;
  onMinhaComanda: () => void;
  accountTotal: number | null;
}

type StatusStep = "received" | "prep" | "ready";

export default function StatusPedido({ mesa, comanda, onNovoPedido, onMinhaComanda, accountTotal, created, status, settings, encerramento, delivery, confirmingDelivery, onConfirmDelivery }: Props) {
  const [now, setNow] = useState(Date.now());
  const elapsed = Math.max(0, Math.floor(((delivery.delivered_at ? Date.parse(delivery.delivered_at) : now) - Date.parse(created)) / 1000));
  const fmt = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;
  const elapsedStr = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

  const steps: { key: StatusStep; label: string; sub: string; icon: string }[] = [
    { key: "received", label: "Pedido Recebido", sub: "Confirmado pelo sistema", icon: "✓" },
    { key: "prep", label: "Em Preparo na Cozinha", sub: "A equipe está preparando seu pedido", icon: "👨‍🍳" },
    { key: "ready", label: "Pronto para Servir!", sub: `Mesa ${mesa} — o garçom está a caminho`, icon: "🎉" },
  ];

  const stepOrder: StatusStep[] = ["received", "prep", "ready"];
  const currentIndex = stepOrder.indexOf(status);

  return (
    <div className="max-w-[420px] mx-auto min-h-screen bg-[#FAFAFA] flex flex-col">
      {/* Header */}
      <div className="bg-[#E05326] px-4 pt-6 pb-8">
        <Marca settings={settings} className="mb-3 w-24 text-white" />
        <h1 className="text-white font-extrabold text-2xl leading-tight">Acompanhamento do Pedido</h1>
        <p className="text-white/70 text-sm mt-1">Mesa {mesa}</p>
      </div>

      {/* Elapsed */}
      <div className="mx-4 -mt-5 bg-white rounded-2xl shadow-sm border border-[#E8E8E5] px-5 py-4 flex items-center justify-between">
        <div>
          <p className="text-[#737370] text-xs font-medium uppercase tracking-wide">Tempo decorrido</p>
          <p className="font-bold text-[#1A1A1A] text-2xl font-mono">{elapsedStr}</p>
        </div>
        {!encerramento && !delivery.delivered_at && <div className="text-right">
          <p className="text-[#737370] text-xs font-medium uppercase tracking-wide">Previsão</p>
          <p className="font-bold text-[#1A1A1A] text-base">~{settings.prep_minutes} min</p>
        </div>}
      </div>

      <div className="flex-1 space-y-5 px-4 pt-5 pb-28">
        <button type="button" onClick={onNovoPedido}
          className="w-full rounded-2xl bg-[#E05326] px-4 py-3 text-base font-bold text-white active:scale-[0.98] transition-transform">
          {encerramento ? "Voltar ao cardápio" : "Pedir mais itens"}
        </button>
        {encerramento && <p role="status" className="bg-white rounded-xl p-4 font-semibold">{encerramento}</p>}
        {delivery.delivered_at && <p role="status" className="rounded-xl bg-green-50 p-4 font-semibold text-green-800">
          Pedido entregue {delivery.delivered_by === "customer" ? "· confirmado pelo cliente" : "· confirmado pela equipe"}
        </p>}
        {onConfirmDelivery && <button type="button" disabled={confirmingDelivery} onClick={onConfirmDelivery}
          className="w-full rounded-2xl bg-green-700 px-4 py-3 text-base font-bold text-white disabled:opacity-60">
          Confirmar que recebi o pedido
        </button>}
        {/* Steps */}
        {!encerramento && !delivery.delivered_at && <div className="bg-white rounded-2xl border border-[#E8E8E5] p-5">
          <div className="space-y-0">
            {steps.map((step, i) => {
              const done = i < currentIndex;
              const active = i === currentIndex;
              const upcoming = i > currentIndex;
              return (
                <div key={step.key} className="flex gap-4">
                  {/* Line */}
                  <div className="flex flex-col items-center">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg flex-shrink-0 transition-all duration-500 ${
                      done ? "bg-green-500" : active ? "bg-[#E05326]" : "bg-[#F3F3F1]"
                    }`}>
                      {done ? (
                        <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      ) : (
                        <span className={upcoming ? "text-[#737370] text-sm" : "text-lg"}>
                          {upcoming ? "○" : step.icon}
                        </span>
                      )}
                    </div>
                    {i < steps.length - 1 && (
                      <div className={`w-0.5 h-10 mt-1 transition-colors duration-500 ${done ? "bg-green-400" : "bg-[#E8E8E5]"}`} />
                    )}
                  </div>
                  {/* Text */}
                  <div className="pb-5">
                    <p className={`font-bold text-sm leading-tight ${upcoming ? "text-[#D1D1CE]" : "text-[#1A1A1A]"}`}>
                      {step.label}
                    </p>
                    <p className={`text-xs mt-0.5 ${upcoming ? "text-[#D1D1CE]" : "text-[#737370]"}`}>
                      {step.sub}
                    </p>
                    {active && (
                      <div className="flex gap-1 mt-2">
                        {[0, 0.2, 0.4].map((delay, j) => (
                          <div
                            key={j}
                            className="w-2 h-2 rounded-full bg-[#E05326]"
                            style={{ animation: `bounce 1s ease-in-out ${delay}s infinite` }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>}

        {/* Items summary */}
        <div>
          <h2 className="font-bold text-[#1A1A1A] text-base mb-3">Itens do pedido</h2>
          <div className="space-y-2">
            {comanda.map((entry) => (
              <div key={entry.id} className="bg-white rounded-xl border border-[#E8E8E5] px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-[#1A1A1A] text-sm">{entry.quantidade}x {entry.item.nome}</p>
                  {entry.extras.length > 0 && (
                    <p className="text-[#737370] text-xs mt-0.5">{entry.extras.join(", ")}</p>
                  )}
                </div>
                <span className="text-[#737370] text-sm">{fmt(entry.item.preco * entry.quantidade)}</span>
              </div>
            ))}
          </div>
        </div>

      </div>

      <BarraComanda total={accountTotal} onOpen={onMinhaComanda} />

      <style>{`
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-6px); }
        }
      `}</style>
    </div>
  );
}
