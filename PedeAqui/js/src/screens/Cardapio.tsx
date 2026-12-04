import BarraComanda from "./BarraComanda";
import Marca from "../Marca";
import { assetPath } from "../api";
import { useState } from "react";
import { ItemCardapio, ItemComanda } from "../App";
import type { Settings } from "../api";

interface Props {
  mesa: string;
  categorias: string[];
  itens: ItemCardapio[];
  settings: Settings;
  comanda: ItemComanda[];
  totalItems: number;
  totalValue: number;
  accountTotal: number | null;
  onSelectItem: (item: ItemCardapio) => void;
  onVerComanda: () => void;
  onMinhaComanda?: () => void;
  deliveryMode?: boolean;
  blocked?: boolean;
}

export default function Cardapio({ mesa, categorias, itens, settings, comanda, totalItems, totalValue, accountTotal, onSelectItem, onVerComanda, onMinhaComanda, deliveryMode, blocked }: Props) {
  const [categoria, setCategoria] = useState("");
  const [busca, setBusca] = useState("");

  const selecionada = categorias.includes(categoria) ? categoria : categorias[0];
  const filtered = itens.filter(
    (i) =>
      i.categoria === selecionada &&
      (busca === "" || i.nome.toLowerCase().includes(busca.toLowerCase()))
  );

  const fmt = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  return (
    <div className="max-w-[420px] mx-auto min-h-screen bg-[#FAFAFA] flex flex-col relative">
      {/* Header */}
      <div className="bg-white border-b border-[#E8E8E5] px-4 pt-4 pb-3 sticky top-0 z-30">
        <div className="flex items-center justify-between mb-3">
          <div>
            <Marca settings={settings} className="w-32 text-lg" />
          </div>
          <div className="bg-[#E05326]/10 rounded-xl px-3 py-1.5">
            <span className="text-[#E05326] font-bold text-sm">
              {deliveryMode ? (blocked ? "Fechado" : "Aberto") : `Mesa ${mesa}`}
            </span>
          </div>
        </div>

        {deliveryMode && <div className="mb-3 space-y-1">
          <h1 className="text-lg font-extrabold">Delivery e retirada</h1>
          {settings.delivery_config.hours && <p className="text-sm text-muted-foreground">{settings.delivery_config.hours}</p>}
          {blocked && <p role="status" className="text-sm font-medium text-muted-foreground">Você pode consultar o cardápio. Os pedidos voltam quando a loja abrir.</p>}
        </div>}

      {/* Search */}
        <div className="relative">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-[#737370]" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
          </svg>
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar no cardápio..."
            className="w-full bg-[#F3F3F1] rounded-xl pl-9 pr-4 py-2.5 text-sm text-[#1A1A1A] placeholder:text-[#737370] outline-none focus:ring-2 focus:ring-[#E05326]/30"
          />
        </div>
      </div>

      {/* Category pills */}
      <div className="flex gap-2 px-4 py-3 overflow-x-auto scrollbar-hide">
        {categorias.map((cat) => (
          <button
            key={cat}
            onClick={() => { setCategoria(cat); setBusca(""); }}
            className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-semibold transition-all ${
              selecionada === cat
                ? "bg-[#E05326] text-white shadow-sm"
                : "bg-white text-[#737370] border border-[#E8E8E5] hover:border-[#E05326] hover:text-[#E05326]"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Items list */}
      <div className={`flex-1 space-y-3 px-4 ${totalItems > 0 ? "pb-44" : "pb-28"}`}>
        {filtered.length === 0 && (
          <div className="text-center py-12 text-[#737370] text-sm">Nenhum item encontrado.</div>
        )}
        {filtered.map((item) => {
          const qty = comanda.filter((c) => c.item.id === item.id).reduce((s, c) => s + c.quantidade, 0);
          return (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-[#E8E8E5] overflow-hidden flex gap-0 shadow-sm active:scale-[0.99] transition-transform"
            >
              <div className="relative w-28 h-28 flex-shrink-0 bg-[#F3F3F1]">
                {item.imagem && <img
                  src={assetPath(item.imagem)}
                  alt={item.imagem.startsWith("/assets/menu/") ? "Imagem ilustrativa" : item.nome}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />}
                {qty > 0 && (
                  <div className="absolute top-2 left-2 bg-[#E05326] text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">
                    {qty}
                  </div>
                )}
              </div>
              <div className="flex-1 p-3 flex flex-col justify-between min-w-0">
                <div>
                  <h3 className="font-bold text-[#1A1A1A] text-sm leading-tight mb-0.5">{item.nome}</h3>
                  {item.descricao && !item.nome.endsWith(item.descricao) &&
                    <p className="text-[#737370] text-xs leading-snug line-clamp-2">{item.descricao}</p>}
                </div>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-[#E05326] font-bold text-base">{fmt(item.preco)}</span>
                  <button
                    onClick={() => onSelectItem(item)}
                    aria-label={`Ver detalhes de ${item.nome}`}
                    className="bg-[#E05326] text-white rounded-xl w-8 h-8 flex items-center justify-center text-xl font-light shadow-sm active:scale-95 transition-transform"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {deliveryMode && totalItems > 0 && <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[420px] border-t border-border bg-white p-4">
        <button type="button" onClick={onVerComanda} disabled={blocked}
          className="action flex w-full items-center justify-between gap-2">
          <span>{totalItems} {totalItems === 1 ? "item" : "itens"}</span>
          <span>Finalizar pedido</span>
          <span>{fmt(totalValue)}</span>
        </button>
      </div>}
      {onMinhaComanda && <BarraComanda total={accountTotal} onOpen={onMinhaComanda}>
        {totalItems > 0 && (
          <button type="button" onClick={onVerComanda}
            className="flex w-full items-center justify-between gap-2 rounded-2xl bg-red-700 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 active:bg-red-900">
            <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs">{totalItems}</span>
            <span>Revisar pedido</span>
            <span className="tabular-nums">{fmt(totalValue)}</span>
          </button>
        )}
      </BarraComanda>}
    </div>
  );
}
