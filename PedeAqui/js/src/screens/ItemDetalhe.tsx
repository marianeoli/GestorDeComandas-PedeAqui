import { assetPath } from "../api";
import { useState } from "react";
import { randomKey } from "../api";
import { ItemCardapio, ItemComanda } from "../App";

interface Props {
  item: ItemCardapio;
  inDialog?: boolean;
  editingEntry: ItemComanda | null;
  onBack: () => void;
  onAdd: (entry: ItemComanda) => void;
}

export default function ItemDetalhe({ item, editingEntry, onBack, onAdd, inDialog }: Props) {
  const [quantidade, setQuantidade] = useState(editingEntry?.quantidade ?? 1);
  const [extras, setExtras] = useState<string[]>(editingEntry?.extras ?? []);
  const [obs, setObs] = useState(editingEntry?.observacao ?? "");

  const fmt = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const toggleExtra = (e: string) => {
    setExtras((prev) => prev.includes(e) ? prev.filter((x) => x !== e) : [...prev, e]);
  };

  const total = item.preco * quantidade;

  const handleAdd = () => {
    onAdd({
      id: editingEntry?.id ?? randomKey(),
      item,
      quantidade,
      extras,
      observacao: obs,
    });
  };

  return (
    <div className={`mx-auto flex max-w-[420px] flex-col bg-[#FAFAFA] ${inDialog ? "" : "min-h-screen"}`}>
      {/* Hero image */}
      <div className="relative h-64 bg-[#F3F3F1] flex-shrink-0">
        {item.imagem && <img src={assetPath(item.imagem)} alt={item.imagem.startsWith("/assets/menu/") ? "Imagem ilustrativa" : item.nome}
          className="w-full h-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
        {item.imagem.startsWith("/assets/menu/") && <span className="absolute bottom-3 right-3 rounded bg-black/60 px-2 py-1 text-xs text-white">Imagem ilustrativa</span>}
        <button
          onClick={onBack}
          aria-label={inDialog ? "Fechar detalhes" : "Voltar"}
          className="absolute top-4 left-4 w-10 h-10 bg-white/90 backdrop-blur rounded-full flex items-center justify-center shadow-md active:scale-95 transition-transform"
        >
          <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="#1A1A1A" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      </div>

      {/* Content */}
      <div className={`flex-1 space-y-5 px-4 py-5 ${inDialog ? "" : "overflow-y-auto pb-32"}`}>
        <div>
          <h1 className="text-[#1A1A1A] font-extrabold text-2xl leading-tight">{item.nome}</h1>
          <p className="text-[#737370] text-sm mt-1.5 leading-relaxed">{item.descricao}</p>
          <div className="mt-3">
            <span className="text-[#E05326] font-bold text-2xl">{fmt(item.preco)}</span>
          </div>
        </div>

        {/* Extras */}
        {item.extras && item.extras.length > 0 && (
          <div>
            <h2 className="font-bold text-[#1A1A1A] text-base mb-3">Personalize seu pedido</h2>
            <div className="space-y-2">
              {item.extras.map((extra) => {
                const checked = extras.includes(extra);
                return (
                  <button
                    key={extra}
                    onClick={() => toggleExtra(extra)}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border-2 transition-all text-left ${
                      checked
                        ? "border-[#E05326] bg-[#E05326]/5"
                        : "border-[#E8E8E5] bg-white hover:border-[#E05326]/40"
                    }`}
                  >
                    <span className={`text-sm font-medium ${checked ? "text-[#E05326]" : "text-[#1A1A1A]"}`}>
                      + {extra}
                    </span>
                    <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-colors ${
                      checked ? "bg-[#E05326] border-[#E05326]" : "border-[#D1D1CE]"
                    }`}>
                      {checked && (
                        <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Observações */}
        <div>
          <h2 className="font-bold text-[#1A1A1A] text-base mb-2">Observações para a cozinha</h2>
          <textarea
            value={obs}
            onChange={(e) => setObs(e.target.value)}
            placeholder="Ex: sem cebola, bem passado, molho à parte..."
            aria-label="Observações para a cozinha"
            maxLength={500}
            rows={3}
            className="w-full bg-white border border-[#E8E8E5] rounded-xl px-4 py-3 text-sm text-[#1A1A1A] placeholder:text-[#737370] outline-none focus:ring-2 focus:ring-[#E05326]/30 resize-none"
          />
        </div>
      </div>

      {/* Bottom action */}
      <div className={`bottom-0 w-full max-w-[420px] border-t border-[#E8E8E5] bg-white p-4 ${inDialog ? "sticky" : "fixed left-1/2 -translate-x-1/2"}`}>
        <div className="flex items-center gap-4 mb-3">
          <span className="text-[#737370] text-sm font-medium">Quantidade</span>
          <div className="flex items-center gap-3 ml-auto">
            <button
              onClick={() => setQuantidade((q) => Math.max(1, q - 1))}
              className="w-10 h-10 rounded-full border-2 border-[#E8E8E5] flex items-center justify-center text-[#1A1A1A] text-xl font-light active:scale-90 transition-transform disabled:opacity-40"
              disabled={quantidade === 1}
            >
              −
            </button>
            <span className="font-bold text-xl text-[#1A1A1A] w-6 text-center">{quantidade}</span>
            <button
              onClick={() => setQuantidade((q) => Math.min(99, q + 1))}
              className="w-10 h-10 rounded-full bg-[#E05326] flex items-center justify-center text-white text-xl font-light active:scale-90 transition-transform"
            >
              +
            </button>
          </div>
        </div>
        <button
          onClick={handleAdd}
          className="w-full bg-[#E05326] text-white rounded-2xl py-4 font-bold text-base flex items-center justify-between px-5 shadow-lg active:scale-[0.98] transition-transform"
        >
          <span>{editingEntry ? "Atualizar item" : inDialog ? "Adicionar ao carrinho" : "Adicionar à Comanda"}</span>
          <span>{fmt(total)}</span>
        </button>
      </div>
    </div>
  );
}
