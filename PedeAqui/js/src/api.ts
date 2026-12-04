import { useCallback, useEffect, useState } from "react";

export interface DeliveryConfig { whatsapp: string; fee: number; minimum: number; open: boolean; hours: string }
export interface DeliveryInfo {
  type: "delivery" | "pickup"; phone: string; method: string; change: number | null; fee: number; whatsapp: string;
  address: { street: string; number: string; district: string; reference: string } | null;
}
export interface Settings { name: string; logo: string; service: number; prep_minutes: number; methods: string[]; delivery_config: DeliveryConfig }
export interface Category { id: number; name: string; position: number; active: number }
export interface Product extends Category {
  category: number; category_name: string; description: string; price: number; image: string; extras: string[];
}
export interface Menu { table_name?: string; settings: Settings; categories: Category[]; products: Product[] }
export interface User { id: number; name: string; email: string; role: "admin" | "staff"; active: number }
export interface Delivery { delivered_at: string | null; delivered_by: "customer" | "staff" | null }
export interface Line extends Delivery {
  id: number; product_id: number | null; name: string; price: number; qty: number;
  extras: string[]; note: string; image: string; cancelled: number; stage: Stage;
  customer_name?: string | null;
}
export interface Order {
  id: number; code: string; customer: string; table_name: string; people: number; note: string;
  opened: string; ended: string | null; status: "ABERTA" | "PAGA" | "CANCELADA";
  partial: number; subtotal: number | null; service: number | null; discount: number | null; total: number | null;
  delivery?: DeliveryInfo | null;
}
export interface Payment { method: string; amount: number }
export interface Detail extends Order { items: Line[]; payments: Payment[] }
export type Stage = "new" | "prep" | "done";
export interface Batch extends Delivery {
  id: number; status: Stage; created: string; table_name: string; items: Line[];
  order_status: Order["status"];
}
export interface CustomerAccount {
  table_name: string;
  status: Order["status"];
  partial: number;
  subtotal: number | null;
  service: number | null;
  discount: number | null;
  total: number | null;
  items: Pick<Line, "id" | "name" | "qty" | "price" | "cancelled" | "stage" | "delivered_at">[];
}
export const siteRoot = new URL(document.querySelector<HTMLMetaElement>('meta[name="pedeaqui-root"]')?.content ?? "./", document.baseURI);
export function assetPath(value: string) {
  return value.startsWith("/assets/") ? new URL(value.slice(1), siteRoot).href : value;
}
export function deliveryUrl() { return new URL("delivery.html", siteRoot).href; }
export function cardapioUrl() { return new URL("index.html", siteRoot).href; }

export const currency = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const dateTime = (value: string) => new Date(value).toLocaleString("pt-BR");
export const cents = (value: string) => Math.round(Number(value.replace(",", ".")) * 100);
export const randomKey = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), value =>
  value.toString(16).padStart(2, "0")).join("");
export const stages = { new: "Recebido", prep: "Em preparo", done: "Pronto" };

class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

export async function api<T = unknown>(path: string, method = "GET", data?: unknown): Promise<T> {
  const unavailable = "O sistema está temporariamente indisponível. Tente novamente em instantes.";
  let response: Response;
  try {
    const route = new URL(path, "https://pedeaqui.invalid/");
    const target = new URL("api/gateway.php", siteRoot);
    target.search = route.search;
    target.searchParams.set("route", route.pathname);
    response = await fetch(target, {
      method, cache: "no-store",
      headers: data === undefined && method !== "POST" ? undefined : { "Content-Type": "application/json" },
      body: data === undefined && method !== "POST" ? undefined : JSON.stringify(data ?? {}),
    });
  } catch {
    throw new ApiError(unavailable, 0);
  }
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new ApiError(unavailable, response.status);
  }
  const result = await response.json().catch(() => { throw new ApiError(unavailable, response.status); });
  if (!response.ok) throw new ApiError(result?.error ?? "Não foi possível concluir a operação.", response.status);
  return result as T;
}

export function useApi<T>(path: string, interval = 0) {
  const [state, setState] = useState<{ path: string; data?: T; error?: string }>();
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision(value => value + 1), []);
  useEffect(() => {
    if (!path) return;
    let active = true;
    let loading = false;
    async function load() {
      if (loading) return;
      loading = true;
      try {
        const data = await api<T>(path);
        if (active) setState({ path, data });
      } catch (error) {
        if (active) setState(previous => ({ path, data: previous?.path === path && !(error instanceof ApiError && [401, 403, 404].includes(error.status)) ? previous.data : undefined, error: (error as Error).message }));
      } finally {
        loading = false;
      }
    }
    void load();
    const timer = interval ? window.setInterval(load, interval) : undefined;
    return () => { active = false; window.clearInterval(timer); };
  }, [path, interval, revision]);
  return { data: path && state?.path === path ? state.data : undefined, error: path && state?.path === path ? state.error : undefined, refresh };
}
