import { assetPath } from "../api";
import { ItemComanda } from "../App";

interface Props {
  mesa: string;
  comanda: ItemComanda[];
  totalValue: number;
  onBack: () => void;
  onRemove: (index: number) => void;
  onEdit: (index: number) => void;
  onConfirm: () => void;
}

export default function RevisaoPedido({ mesa, comanda, totalValue, onBack, onRemove, onEdit, onConfirm }: Props) {
  const fmt = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  return (
    <div className="max-w-[420px] mx-auto min-h-screen bg-[#FAFAFA] flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-[#E8E8E5] px-4 pt-4 pb-3 sticky top-0 z-30 flex items-center gap-3">
        <button
          onClick={onBack}
          className="w-10 h-10 rounded-full border border-[#E8E8E5] flex items-center justify-center active:scale-90 transition-transform"
        >
          <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="#1A1A1A" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div>
          <h1 className="font-extrabold text-[#1A1A1A] text-lg leading-tight">Sua Comanda</h1>
          <p className="text-[#737370] text-xs">Mesa {mesa}</p>
        </div>
      </div>

      {/* Items */}
      <div className="flex-1 overflow-y-auto px-4 py-4 pb-64 space-y-3">
        {comanda.length === 0 && (
          <div className="text-center py-12 text-[#737370] text-sm">
            <div className="text-4xl mb-3">🛒</div>
            Sua comanda está vazia.
          </div>
        )}
        {comanda.map((entry, i) => (
          <div key={entry.id} className="bg-white rounded-2xl border border-[#E8E8E5] p-4 shadow-sm">
            <div className="flex gap-3">
              <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#F3F3F1] flex-shrink-0">
                <img src={entry.item.imagem ? assetPath(entry.item.imagem) : undefined} alt={entry.item.nome} className="w-full h-full object-cover" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-[#1A1A1A] text-sm leading-tight">{entry.item.nome}</h3>
                  <span className="font-bold text-[#E05326] text-sm flex-shrink-0">
                    {fmt(entry.item.preco * entry.quantidade)}
                  </span>
                </div>
                <p className="text-[#737370] text-xs mt-0.5">{entry.quantidade}x {fmt(entry.item.preco)}</p>
                {entry.extras.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {entry.extras.map((e) => (
                      <span key={e} className="bg-[#E05326]/10 text-[#E05326] text-xs font-medium px-2 py-0.5 rounded-full">
                        + {e}
                      </span>
                    ))}
                  </div>
                )}
                {entry.observacao && (
                  <p className="text-[#737370] text-xs mt-1.5 italic">"{entry.observacao}"</p>
                )}
              </div>
            </div>
            <div className="flex gap-2 mt-3 pt-3 border-t border-[#F3F3F1]">
              <button
                onClick={() => onEdit(i)}
                className="flex-1 py-2 rounded-xl border border-[#E8E8E5] text-[#737370] text-sm font-medium hover:border-[#E05326] hover:text-[#E05326] transition-colors"
              >
                Editar
              </button>
              <button
                onClick={() => onRemove(i)}
                className="flex-1 py-2 rounded-xl border border-[#E8E8E5] text-[#737370] text-sm font-medium hover:border-red-400 hover:text-red-500 transition-colors"
              >
                Remover
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Summary & confirm */}
      {comanda.length > 0 && (
        <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[420px] bg-white border-t border-[#E8E8E5] p-4 space-y-3">
          {/* Total */}
          <div className="flex items-center justify-between px-1">
            <span className="text-[#737370] font-medium">Total</span>
            <span className="font-extrabold text-[#1A1A1A] text-xl">{fmt(totalValue)}</span>
          </div>

          {/* Payment note */}
          <div className="bg-blue-50 rounded-xl px-4 py-3 flex gap-2.5">
            <span className="text-blue-500 text-base flex-shrink-0 mt-0.5">ℹ️</span>
            <p className="text-blue-700 text-xs leading-relaxed">
              O pagamento é realizado diretamente no balcão/caixa ao final do consumo. Não há cobrança online.
            </p>
          </div>

          <button
            onClick={onConfirm}
            className="w-full bg-[#E05326] text-white rounded-2xl py-4 font-bold text-base shadow-lg active:scale-[0.98] transition-transform"
          >
            Confirmar e Enviar Pedido
          </button>
        </div>
      )}
    </div>
  );
}
