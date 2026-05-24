"use client";

import { ArrowDownToLine, ArrowUpFromLine, Pencil, Trash2 } from "lucide-react";
import type { Product } from "@/lib/api";

interface ProductTableProps {
  products: Product[];
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
  onMovement: (product: Product, kind: "in" | "out") => void;
}

export default function ProductTable({
  products,
  onEdit,
  onDelete,
  onMovement,
}: ProductTableProps) {
  if (products.length === 0) {
    return (
      <div
        className="rounded-lg border border-dashed p-10 text-center text-sm opacity-60"
        style={{ borderColor: "var(--color-border)" }}
      >
        No hay productos cargados.
      </div>
    );
  }

  return (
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
            <th className="px-4 py-3">Producto</th>
            <th className="px-4 py-3">Código</th>
            <th className="px-4 py-3 text-right">Costo</th>
            <th className="px-4 py-3 text-right">Venta</th>
            <th className="px-4 py-3 text-right">Stock</th>
            <th className="px-4 py-3 text-right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product, idx) => (
            <tr
              key={product.id}
              className="border-t hover:bg-[var(--color-bg)]"
              style={{ borderColor: "var(--color-border)" }}
            >
              <td className="px-4 py-3">
                <div className="font-medium">{product.name}</div>
                {product.description ? (
                  <div className="line-clamp-1 text-xs opacity-60">
                    {product.description}
                  </div>
                ) : null}
              </td>
              <td className="px-4 py-3 font-mono text-xs opacity-80">
                {product.code}
              </td>
              <td className="px-4 py-3 text-right tabular-nums opacity-80">
                ${product.cost.toFixed(2)}
              </td>
              <td className="px-4 py-3 text-right tabular-nums">
                ${product.price.toFixed(2)}
              </td>
              <td className="px-4 py-3 text-right tabular-nums">
                <span
                  className={
                    product.quantity === 0
                      ? "text-red-600 dark:text-red-400"
                      : product.quantity < 5
                        ? "text-amber-600 dark:text-amber-400"
                        : ""
                  }
                >
                  {product.quantity}
                </span>
              </td>
              <td className="px-4 py-3 text-right">
                <div className="flex justify-end gap-1">
                  <IconButton
                    title="Ingreso de stock"
                    onClick={() => onMovement(product, "in")}
                  >
                    <ArrowDownToLine className="h-4 w-4" />
                  </IconButton>
                  <IconButton
                    title="Salida / venta"
                    onClick={() => onMovement(product, "out")}
                  >
                    <ArrowUpFromLine className="h-4 w-4" />
                  </IconButton>
                  <IconButton title="Editar" onClick={() => onEdit(product)}>
                    <Pencil className="h-4 w-4" />
                  </IconButton>
                  <IconButton
                    title="Eliminar"
                    onClick={() => onDelete(product)}
                    danger
                  >
                    <Trash2 className="h-4 w-4" />
                  </IconButton>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function IconButton({
  children,
  title,
  onClick,
  danger,
}: {
  children: React.ReactNode;
  title: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`rounded-md border p-1.5 transition hover:bg-[var(--color-border)] ${
        danger ? "text-red-600 dark:text-red-400" : ""
      }`}
      style={{ borderColor: "var(--color-border)" }}
    >
      {children}
    </button>
  );
}
