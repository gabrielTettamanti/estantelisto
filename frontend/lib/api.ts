export type UserRole = "admin" | "user";

export interface User {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  name: string;
  code: string;
  barcode: string;
  description: string;
  quantity: number;
  images: string[] | null;
  cost: number;
  price: number;
  created_at: string;
  updated_at: string;
}

export type ProductInput = Omit<Product, "id" | "created_at" | "updated_at">;

export type MovementType = "in" | "out" | "create" | "edit" | "delete";

export interface Movement {
  id: string;
  product_id: string;
  product?: Product | null;
  user_id: string;
  user?: User | null;
  type: MovementType;
  quantity_delta: number;
  unit_cost: number;
  unit_price: number;
  is_sale: boolean;
  reason: string;
  created_at: string;
}

export interface MovementInput {
  type: "in" | "out";
  quantity: number;
  unit_cost?: number;
  unit_price?: number;
  is_sale?: boolean;
  reason?: string;
}

export interface DashboardKpi {
  total_products: number;
  total_stock_units: number;
  stock_value_cost: number;
  stock_value_retail: number;
  sales_count: number;
  sales_revenue: number;
  sales_cogs: number;
  sales_profit: number;
  purchases_count: number;
  purchases_cost: number;
  range_days: number;
}

export interface SeriesPoint {
  date: string;
  sales: number;
  revenue: number;
  profit: number;
}

export interface TopProduct {
  product_id: string;
  product_name: string;
  units_sold: number;
  revenue: number;
  profit: number;
}

export interface LowStockProduct {
  id: string;
  name: string;
  code: string;
  quantity: number;
}

export interface DashboardResponse {
  kpi: DashboardKpi;
  series: SeriesPoint[];
  top_products: TopProduct[];
  recent_movements: Movement[];
  low_stock: LowStockProduct[];
  low_stock_threshold: number;
}

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080/api";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    credentials: "include",
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
    ...init,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch {
      /* ignore */
    }
    throw new ApiError(message, res.status);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

// ---- Auth ----
export const auth = {
  login: (username: string, password: string) =>
    request<{ user: User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),
  logout: () => request<void>("/auth/logout", { method: "POST" }),
  refresh: () => request<{ user: User }>("/auth/refresh", { method: "POST" }),
  me: () => request<User>("/auth/me"),
  changePassword: (current_password: string, new_password: string) =>
    request<void>("/auth/password", {
      method: "PUT",
      body: JSON.stringify({ current_password, new_password }),
    }),
};

// ---- Products ----
export const products = {
  list: (search?: string) =>
    request<Product[]>(
      `/products${search ? `?search=${encodeURIComponent(search)}` : ""}`,
    ),
  create: (input: ProductInput) =>
    request<Product>("/products", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  update: (id: string, input: ProductInput) =>
    request<Product>(`/products/${id}`, {
      method: "PUT",
      body: JSON.stringify(input),
    }),
  remove: (id: string) =>
    request<void>(`/products/${id}`, { method: "DELETE" }),
  movements: (id: string) =>
    request<Movement[]>(`/products/${id}/movements`),
  registerMovement: (id: string, input: MovementInput) =>
    request<{ movement: Movement; product: Product }>(
      `/products/${id}/movements`,
      { method: "POST", body: JSON.stringify(input) },
    ),
};

// ---- Movements ----
export interface MovementFilters {
  type?: string;
  is_sale?: boolean;
  from?: string; // YYYY-MM-DD
  to?: string;
  product_id?: string;
  limit?: number;
}

function movementFiltersToQuery(params: MovementFilters): string {
  const q = new URLSearchParams();
  if (params.type) q.set("type", params.type);
  if (params.is_sale !== undefined) q.set("is_sale", String(params.is_sale));
  if (params.from) q.set("from", params.from);
  if (params.to) q.set("to", params.to);
  if (params.product_id) q.set("product_id", params.product_id);
  if (params.limit) q.set("limit", String(params.limit));
  return q.toString();
}

export const movements = {
  list: (params: MovementFilters = {}) => {
    const qs = movementFiltersToQuery(params);
    return request<Movement[]>(`/movements${qs ? `?${qs}` : ""}`);
  },
  exportCsvUrl: (params: MovementFilters = {}) => {
    const qs = movementFiltersToQuery(params);
    return `${API_URL}/movements/export.csv${qs ? `?${qs}` : ""}`;
  },
};

// ---- Stats ----
export const stats = {
  dashboard: (range = 30) =>
    request<DashboardResponse>(`/stats/dashboard?range=${range}`),
};

// ---- Users ----
export const users = {
  list: () => request<User[]>("/users"),
  create: (input: { username: string; email: string; password: string; role: UserRole }) =>
    request<User>("/users", { method: "POST", body: JSON.stringify(input) }),
  update: (
    id: string,
    input: {
      username?: string;
      email?: string;
      role?: UserRole;
      password?: string;
    },
  ) => request<User>(`/users/${id}`, { method: "PUT", body: JSON.stringify(input) }),
  remove: (id: string) => request<void>(`/users/${id}`, { method: "DELETE" }),
};
