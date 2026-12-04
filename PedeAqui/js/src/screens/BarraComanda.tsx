import type { ReactNode } from "react";
import { currency } from "../api";

export default function BarraComanda({ total, onOpen, children }: {
  total: number | null;
  onOpen: () => void;
  children?: ReactNode;
}) {
  return <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[420px] space-y-2 border-t border-border bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_#00000014]">
    {children}
    <button type="button" onClick={onOpen}
      className="flex w-full items-center justify-between gap-3 rounded-2xl bg-[#B83E19] px-4 py-4 text-left font-bold text-white transition-colors hover:bg-[#A23616] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:bg-[#923013]">
      <span>Minha comanda</span>
      <span className="shrink-0 text-lg tabular-nums">{total === null ? "—" : currency(total)}</span>
    </button>
  </div>;
}
