"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  Boxes,
  DollarSign,
  ShoppingCart,
  TrendingUp,
  Wallet,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import { stats, type DashboardResponse } from "@/lib/api";
import { useTheme } from "@/components/ThemeProvider";

export default function DashboardPage() {
  return (
    <AppShell>
      <DashboardView />
    </AppShell>
  );
}

const RANGES = [7, 30, 90, 180];

function DashboardView() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [range, setRange] = useState(30);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { resolved } = useTheme();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await stats.dashboard(range);
        if (!cancelled) setData(res);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Error al cargar");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [range]);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="text-sm opacity-60">
            Resumen de stock, ventas y ganancias.
          </p>
        </div>
        <div className="flex gap-1">
          {RANGES.map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium ${
                range === r
                  ? "bg-[var(--color-fg)] text-[var(--color-bg)]"
                  : "hover:bg-[var(--color-border)]"
              }`}
              style={{ borderColor: "var(--color-border)" }}
            >
              {r}d
            </button>
          ))}
        </div>
      </header>

      {error ? (
        <p className="rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </p>
      ) : null}

      {loading || !data ? (
        <p className="text-sm opacity-60">Cargando...</p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              icon={<Boxes className="h-4 w-4" />}
              label="Productos"
              value={data.kpi.total_products.toString()}
              hint={`${data.kpi.total_stock_units} unidades en stock`}
            />
            <KpiCard
              icon={<Wallet className="h-4 w-4" />}
              label="Valor de stock (costo)"
              value={currency(data.kpi.stock_value_cost)}
              hint={`Retail: ${currency(data.kpi.stock_value_retail)}`}
            />
            <KpiCard
              icon={<ShoppingCart className="h-4 w-4" />}
              label={`Ventas (${range}d)`}
              value={data.kpi.sales_count.toString()}
              hint={`Ingresos: ${currency(data.kpi.sales_revenue)}`}
            />
            <KpiCard
              icon={<TrendingUp className="h-4 w-4" />}
              label={`Ganancia (${range}d)`}
              value={currency(data.kpi.sales_profit)}
              hint={`Margen: ${
                data.kpi.sales_revenue > 0
                  ? ((data.kpi.sales_profit / data.kpi.sales_revenue) * 100).toFixed(1)
                  : "0"
              }%`}
              positive={data.kpi.sales_profit >= 0}
            />
          </div>

          {data.low_stock && data.low_stock.length > 0 ? (
            <section
              className="rounded-lg border p-4 shadow-sm"
              style={{
                backgroundColor: "var(--color-bg-elevated)",
                borderColor: "var(--color-border)",
              }}
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="h-4 w-4" />
                  Stock bajo ({data.low_stock.length})
                </h2>
                <span className="text-xs opacity-60">
                  Umbral: ≤ {data.low_stock_threshold} unidades
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {data.low_stock.map((p) => (
                  <div
                    key={p.id}
                    className={`rounded-md border px-3 py-2 text-xs ${
                      p.quantity === 0
                        ? "border-red-400/60 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
                        : "border-amber-400/60 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200"
                    }`}
                  >
                    <div className="font-medium">{p.name}</div>
                    <div className="flex items-center gap-2 text-[11px] opacity-80">
                      <span className="font-mono">{p.code}</span>
                      <span>·</span>
                      <span className="font-semibold tabular-nums">
                        {p.quantity === 0 ? "Sin stock" : `${p.quantity} u.`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          <Section title="Ventas por día">
            <div className="h-72">
              <ResponsiveContainer>
                <BarChart data={data.series} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={resolved === "dark" ? "#1f2937" : "#e2e8f0"}
                  />
                  <XAxis
                    dataKey="date"
                    fontSize={11}
                    tickFormatter={(d) => d.slice(5)}
                    stroke={resolved === "dark" ? "#94a3b8" : "#64748b"}
                  />
                  <YAxis
                    fontSize={11}
                    stroke={resolved === "dark" ? "#94a3b8" : "#64748b"}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: resolved === "dark" ? "#111827" : "#ffffff",
                      border: `1px solid ${resolved === "dark" ? "#1f2937" : "#e2e8f0"}`,
                      borderRadius: 6,
                      fontSize: 12,
                    }}
                    formatter={(value, name) => {
                      const v = typeof value === "number" ? value : Number(value);
                      const key = String(name);
                      if (key === "sales") return [v, "Ventas"];
                      return [currency(v), key === "revenue" ? "Ingresos" : "Ganancia"];
                    }}
                  />
                  <Legend
                    formatter={(v) =>
                      v === "sales" ? "Ventas" : v === "revenue" ? "Ingresos" : "Ganancia"
                    }
                  />
                  <Bar dataKey="revenue" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="profit" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Section title="Top productos">
              {data.top_products.length === 0 ? (
                <p className="text-sm opacity-60">Sin ventas en el período.</p>
              ) : (
                <table className="min-w-full text-sm">
                  <thead style={{ backgroundColor: "var(--color-bg)" }}>
                    <tr className="text-left text-xs font-semibold uppercase tracking-wider opacity-70">
                      <th className="px-3 py-2">Producto</th>
                      <th className="px-3 py-2 text-right">Unid.</th>
                      <th className="px-3 py-2 text-right">Ingresos</th>
                      <th className="px-3 py-2 text-right">Ganancia</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.top_products.map((p) => (
                      <tr
                        key={p.product_id}
                        className="border-t"
                        style={{ borderColor: "var(--color-border)" }}
                      >
                        <td className="px-3 py-2">{p.product_name || "—"}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{p.units_sold}</td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {currency(p.revenue)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {currency(p.profit)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Section>

            <Section title="Movimientos recientes">
              {data.recent_movements.length === 0 ? (
                <p className="text-sm opacity-60">Sin movimientos.</p>
              ) : (
                <ul className="divide-y" style={{ borderColor: "var(--color-border)" }}>
                  {data.recent_movements.map((m) => (
                    <li
                      key={m.id}
                      className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium">
                          {m.product?.name ?? "—"}
                        </div>
                        <div className="text-xs opacity-60">
                          {labelForType(m.type)} · {m.user?.username ?? "—"} ·{" "}
                          {new Date(m.created_at).toLocaleString()}
                        </div>
                      </div>
                      <div className="text-right text-xs tabular-nums">
                        <div className={m.quantity_delta >= 0 ? "" : "opacity-70"}>
                          {m.quantity_delta > 0 ? "+" : ""}
                          {m.quantity_delta}
                        </div>
                        <div className="opacity-60">{currency(m.unit_price)}</div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          </div>
        </>
      )}
    </div>
  );
}

function KpiCard({
  icon,
  label,
  value,
  hint,
  positive = true,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
  positive?: boolean;
}) {
  return (
    <div
      className="rounded-lg border p-4 shadow-sm"
      style={{
        backgroundColor: "var(--color-bg-elevated)",
        borderColor: "var(--color-border)",
      }}
    >
      <div className="mb-2 flex items-center justify-between text-xs opacity-70">
        <span>{label}</span>
        {icon}
      </div>
      <div
        className={`text-2xl font-semibold tabular-nums ${
          positive ? "" : "text-red-600 dark:text-red-400"
        }`}
      >
        {value}
      </div>
      {hint ? <div className="mt-1 text-xs opacity-60">{hint}</div> : null}
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className="rounded-lg border p-4 shadow-sm"
      style={{
        backgroundColor: "var(--color-bg-elevated)",
        borderColor: "var(--color-border)",
      }}
    >
      <h2 className="mb-3 text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function currency(n: number): string {
  return n.toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 2,
  });
}

function labelForType(t: string): string {
  return (
    { in: "Ingreso", out: "Salida", create: "Creación", edit: "Edición", delete: "Eliminación" } as Record<
      string,
      string
    >
  )[t] ?? t;
}
