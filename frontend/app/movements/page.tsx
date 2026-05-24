"use client";

import { useEffect, useMemo, useState } from "react";
import { Download } from "lucide-react";
import AppShell from "@/components/AppShell";
import {
  movements as movementsApi,
  type Movement,
  type MovementFilters,
} from "@/lib/api";

const TYPE_LABELS: Record<string, { label: string; color: string }> = {
  in: { label: "Ingreso", color: "text-green-700 dark:text-green-400" },
  out: { label: "Salida", color: "text-orange-700 dark:text-orange-400" },
  create: { label: "Creación", color: "text-blue-700 dark:text-blue-400" },
  edit: { label: "Edición", color: "opacity-70" },
  delete: { label: "Eliminación", color: "text-red-700 dark:text-red-400" },
};

export default function MovementsPage() {
  return (
    <AppShell>
      <MovementsView />
    </AppShell>
  );
}

function MovementsView() {
  const [items, setItems] = useState<Movement[]>([]);
  const [filterType, setFilterType] = useState<string>("");
  const [from, setFrom] = useState<string>("");
  const [to, setTo] = useState<string>("");
  const [loading, setLoading] = useState(true);

  const filters: MovementFilters = useMemo(
    () => ({
      type: filterType || undefined,
      from: from || undefined,
      to: to || undefined,
      limit: 500,
    }),
    [filterType, from, to],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const data = await movementsApi.list(filters);
        if (!cancelled) setItems(data);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [filters]);

  const csvUrl = movementsApi.exportCsvUrl(filters);

  const presets = [
    { label: "Hoy", days: 0 },
    { label: "Últimos 7 días", days: 7 },
    { label: "Últimos 30 días", days: 30 },
    { label: "Este mes", days: -1 },
  ];

  const applyPreset = (days: number) => {
    const today = new Date();
    if (days === -1) {
      const first = new Date(today.getFullYear(), today.getMonth(), 1);
      setFrom(first.toISOString().slice(0, 10));
      setTo(today.toISOString().slice(0, 10));
      return;
    }
    const since = new Date();
    since.setDate(since.getDate() - days);
    setFrom(since.toISOString().slice(0, 10));
    setTo(today.toISOString().slice(0, 10));
  };

  const clearDates = () => {
    setFrom("");
    setTo("");
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Movimientos</h1>
          <p className="text-sm opacity-60">
            Historial completo de altas, bajas y ediciones.
          </p>
        </div>
        <a
          href={csvUrl}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-[var(--color-border)]"
          style={{ borderColor: "var(--color-border)" }}
        >
          <Download className="h-4 w-4" />
          Exportar CSV
        </a>
      </header>

      <section
        className="space-y-3 rounded-lg border p-4"
        style={{
          backgroundColor: "var(--color-bg-elevated)",
          borderColor: "var(--color-border)",
        }}
      >
        <div className="flex flex-wrap gap-2">
          {[
            { value: "", label: "Todos" },
            { value: "in", label: "Ingresos" },
            { value: "out", label: "Salidas / ventas" },
            { value: "create", label: "Creación" },
            { value: "edit", label: "Edición" },
            { value: "delete", label: "Eliminación" },
          ].map((opt) => (
            <button
              key={opt.value}
              onClick={() => setFilterType(opt.value)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition ${
                filterType === opt.value
                  ? "bg-[var(--color-fg)] text-[var(--color-bg)]"
                  : "hover:bg-[var(--color-border)]"
              }`}
              style={{ borderColor: "var(--color-border)" }}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs opacity-80">
            <span>Desde</span>
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="form-input"
              style={{ width: "auto" }}
            />
          </label>
          <label className="flex flex-col gap-1 text-xs opacity-80">
            <span>Hasta</span>
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="form-input"
              style={{ width: "auto" }}
            />
          </label>
          <div className="flex flex-wrap gap-1 pb-0.5">
            {presets.map((p) => (
              <button
                key={p.label}
                onClick={() => applyPreset(p.days)}
                className="rounded-md border px-2.5 py-1 text-xs hover:bg-[var(--color-border)]"
                style={{ borderColor: "var(--color-border)" }}
              >
                {p.label}
              </button>
            ))}
            {(from || to) && (
              <button
                onClick={clearDates}
                className="rounded-md px-2.5 py-1 text-xs opacity-60 hover:opacity-100"
              >
                Limpiar
              </button>
            )}
          </div>
        </div>
      </section>

      {loading ? (
        <p className="text-sm opacity-60">Cargando...</p>
      ) : (
        <div
          className="overflow-hidden rounded-lg border shadow-sm"
          style={{
            backgroundColor: "var(--color-bg-elevated)",
            borderColor: "var(--color-border)",
          }}
        >
          <table className="min-w-full text-sm">
            <thead style={{ backgroundColor: "var(--color-bg)" }}>
              <tr className="text-left text-xs font-semibold uppercase tracking-wider opacity-70">
                <th className="px-4 py-3">Fecha</th>
                <th className="px-4 py-3">Tipo</th>
                <th className="px-4 py-3">Producto</th>
                <th className="px-4 py-3">Usuario</th>
                <th className="px-4 py-3 text-right">Cantidad</th>
                <th className="px-4 py-3 text-right">P. costo</th>
                <th className="px-4 py-3 text-right">P. venta</th>
                <th className="px-4 py-3">Motivo</th>
              </tr>
            </thead>
            <tbody>
              {items.map((m) => {
                const t = TYPE_LABELS[m.type] ?? { label: m.type, color: "" };
                return (
                  <tr
                    key={m.id}
                    className="border-t"
                    style={{ borderColor: "var(--color-border)" }}
                  >
                    <td className="px-4 py-2 text-xs opacity-70">
                      {new Date(m.created_at).toLocaleString()}
                    </td>
                    <td className={`px-4 py-2 text-xs font-medium ${t.color}`}>
                      {t.label}
                      {m.is_sale ? " · venta" : ""}
                    </td>
                    <td className="px-4 py-2">
                      {m.product?.name ?? <span className="opacity-50">—</span>}
                    </td>
                    <td className="px-4 py-2 text-xs">
                      {m.user?.username ?? "—"}
                    </td>
                    <td className="px-4 py-2 text-right tabular-nums">
                      {m.quantity_delta > 0 ? "+" : ""}
                      {m.quantity_delta}
                    </td>
                    <td className="px-4 py-2 text-right tabular-nums opacity-70">
                      ${m.unit_cost.toFixed(2)}
                    </td>
                    <td className="px-4 py-2 text-right tabular-nums">
                      ${m.unit_price.toFixed(2)}
                    </td>
                    <td className="px-4 py-2 text-xs opacity-70">
                      {m.reason || "—"}
                    </td>
                  </tr>
                );
              })}
              {items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-sm opacity-60">
                    Sin movimientos en el período.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
