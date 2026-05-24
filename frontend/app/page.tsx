"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import AppShell from "@/components/AppShell";
import ProductForm from "@/components/ProductForm";
import ProductTable from "@/components/ProductTable";
import MovementModal from "@/components/MovementModal";
import {
  products as productsApi,
  type Product,
  type ProductInput,
  type MovementInput,
} from "@/lib/api";

export default function HomePage() {
  return (
    <AppShell>
      <ProductsView />
    </AppShell>
  );
}

function ProductsView() {
  const [items, setItems] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [movementTarget, setMovementTarget] = useState<{
    product: Product;
    kind: "in" | "out";
  } | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await productsApi.list();
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar productos");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Client-side filter for instant feedback
  const filtered = useMemo(() => {
    if (!search.trim()) return items;
    const q = search.trim().toLowerCase();
    return items.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        (p.barcode ?? "").toLowerCase().includes(q),
    );
  }, [items, search]);

  const handleSubmit = async (values: ProductInput) => {
    setSubmitting(true);
    try {
      if (editing) {
        await productsApi.update(editing.id, values);
      } else {
        await productsApi.create(values);
      }
      setShowForm(false);
      setEditing(null);
      await refresh();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (product: Product) => {
    if (!confirm(`¿Eliminar "${product.name}"?`)) return;
    try {
      await productsApi.remove(product.id);
      await refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error al eliminar");
    }
  };

  const handleMovement = async (values: MovementInput) => {
    if (!movementTarget) return;
    await productsApi.registerMovement(movementTarget.product.id, values);
    await refresh();
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Productos</h1>
          <p className="text-sm opacity-60">
            Catálogo, stock y movimientos.
          </p>
        </div>
        <button
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
          className="flex items-center gap-1.5 rounded-md px-4 py-2 text-sm font-medium"
          style={{
            backgroundColor: "var(--color-accent)",
            color: "var(--color-accent-fg)",
          }}
        >
          <Plus className="h-4 w-4" />
          Nuevo producto
        </button>
      </header>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nombre, código o barras..."
          className="form-input pl-9"
        />
      </div>

      {showForm ? (
        <section>
          <h2 className="mb-3 text-base font-medium">
            {editing ? "Editar producto" : "Nuevo producto"}
          </h2>
          <ProductForm
            initialValue={editing}
            onSubmit={handleSubmit}
            onCancel={() => {
              setShowForm(false);
              setEditing(null);
            }}
            submitting={submitting}
          />
        </section>
      ) : null}

      {error ? (
        <p className="rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="text-sm opacity-60">Cargando...</p>
      ) : (
        <ProductTable
          products={filtered}
          onEdit={(p) => {
            setEditing(p);
            setShowForm(true);
          }}
          onDelete={handleDelete}
          onMovement={(product, kind) => setMovementTarget({ product, kind })}
        />
      )}

      {movementTarget ? (
        <MovementModal
          product={movementTarget.product}
          kind={movementTarget.kind}
          onClose={() => setMovementTarget(null)}
          onSubmit={handleMovement}
        />
      ) : null}
    </div>
  );
}
