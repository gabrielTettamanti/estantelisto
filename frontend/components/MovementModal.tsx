"use client";

import { FormEvent, useState } from "react";
import { X } from "lucide-react";
import type { Product, MovementInput } from "@/lib/api";

interface MovementModalProps {
  product: Product;
  kind: "in" | "out";
  onClose: () => void;
  onSubmit: (values: MovementInput) => Promise<void>;
}

export default function MovementModal({
  product,
  kind,
  onClose,
  onSubmit,
}: MovementModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [unitCost, setUnitCost] = useState<number>(product.cost);
  const [unitPrice, setUnitPrice] = useState<number>(product.price);
  const [isSale, setIsSale] = useState(kind === "out");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const title =
    kind === "in" ? "Ingreso de stock" : "Salida / Venta";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (quantity <= 0) {
      setError("La cantidad debe ser mayor a 0");
      return;
    }
    if (kind === "out" && quantity > product.quantity) {
      setError(`Stock insuficiente (disponible: ${product.quantity})`);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        type: kind,
        quantity,
        unit_cost: unitCost,
        unit_price: unitPrice,
        is_sale: kind === "out" ? isSale : false,
        reason,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        className="w-full max-w-md rounded-lg border p-6 shadow-lg"
        style={{
          backgroundColor: "var(--color-bg-elevated)",
          borderColor: "var(--color-border)",
        }}
      >
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h2 className="text-lg font-semibold">{title}</h2>
            <p className="text-xs opacity-60">
              {product.name} · stock actual: {product.quantity}
            </p>
          </div>
          <button onClick={onClose} className="rounded-md p-1 hover:bg-[var(--color-border)]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <label className="block">
            <span className="mb-1 block text-xs font-medium opacity-80">Cantidad</span>
            <input
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(Number.parseInt(e.target.value || "0", 10))}
              required
              autoFocus
              className="form-input"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-xs font-medium opacity-80">
                Precio costo unitario
              </span>
              <input
                type="number"
                step="0.01"
                min={0}
                value={unitCost}
                onChange={(e) =>
                  setUnitCost(Number.parseFloat(e.target.value || "0"))
                }
                className="form-input"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium opacity-80">
                Precio venta unitario
              </span>
              <input
                type="number"
                step="0.01"
                min={0}
                value={unitPrice}
                onChange={(e) =>
                  setUnitPrice(Number.parseFloat(e.target.value || "0"))
                }
                className="form-input"
              />
            </label>
          </div>

          {kind === "out" ? (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={isSale}
                onChange={(e) => setIsSale(e.target.checked)}
              />
              <span>Marcar como venta (cuenta en estadísticas)</span>
            </label>
          ) : null}

          <label className="block">
            <span className="mb-1 block text-xs font-medium opacity-80">
              Motivo / nota
            </span>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={kind === "in" ? "Compra a proveedor X" : "Venta mostrador"}
              className="form-input"
            />
          </label>

          {error ? (
            <p className="rounded border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-[var(--color-border)]"
              style={{ borderColor: "var(--color-border)" }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md px-4 py-2 text-sm font-medium disabled:opacity-60"
              style={{
                backgroundColor: "var(--color-accent)",
                color: "var(--color-accent-fg)",
              }}
            >
              {submitting ? "Guardando..." : "Confirmar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
