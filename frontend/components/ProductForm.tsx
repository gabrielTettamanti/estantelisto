"use client";

import { FormEvent, useEffect, useState } from "react";
import type { Product, ProductInput } from "@/lib/api";

interface ProductFormProps {
  initialValue?: Product | null;
  onSubmit: (values: ProductInput) => Promise<void>;
  onCancel?: () => void;
  submitting?: boolean;
}

const empty: ProductInput = {
  name: "",
  code: "",
  barcode: "",
  description: "",
  quantity: 0,
  images: [],
  cost: 0,
  price: 0,
};

export default function ProductForm({
  initialValue,
  onSubmit,
  onCancel,
  submitting,
}: ProductFormProps) {
  const [values, setValues] = useState<ProductInput>(empty);
  const [imagesText, setImagesText] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialValue) {
      setValues({
        name: initialValue.name,
        code: initialValue.code,
        barcode: initialValue.barcode,
        description: initialValue.description,
        quantity: initialValue.quantity,
        images: initialValue.images ?? [],
        cost: initialValue.cost,
        price: initialValue.price,
      });
      setImagesText((initialValue.images ?? []).join("\n"));
    } else {
      setValues(empty);
      setImagesText("");
    }
  }, [initialValue]);

  const handleChange = (
    field: keyof ProductInput,
    value: string,
  ) => {
    setValues((prev) => ({
      ...prev,
      [field]:
        field === "quantity"
          ? Number.parseInt(value || "0", 10)
          : field === "price" || field === "cost"
            ? Number.parseFloat(value || "0")
            : value,
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const images = imagesText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    try {
      await onSubmit({ ...values, images });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar");
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-lg border p-6 shadow-sm"
      style={{
        backgroundColor: "var(--color-bg-elevated)",
        borderColor: "var(--color-border)",
      }}
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="Nombre" required>
          <input
            type="text"
            value={values.name}
            onChange={(e) => handleChange("name", e.target.value)}
            required
            className="form-input"
          />
        </Field>

        <Field label="Código" required>
          <input
            type="text"
            value={values.code}
            onChange={(e) => handleChange("code", e.target.value)}
            required
            className="form-input"
          />
        </Field>

        <Field label="Código de barras">
          <input
            type="text"
            value={values.barcode}
            onChange={(e) => handleChange("barcode", e.target.value)}
            className="form-input"
          />
        </Field>

        <Field label="Cantidad">
          <input
            type="number"
            min="0"
            value={values.quantity}
            onChange={(e) => handleChange("quantity", e.target.value)}
            className="form-input"
          />
        </Field>

        <Field label="Precio costo" required>
          <input
            type="number"
            step="0.01"
            min="0"
            value={values.cost}
            onChange={(e) => handleChange("cost", e.target.value)}
            required
            className="form-input"
          />
        </Field>

        <Field label="Precio venta" required>
          <input
            type="number"
            step="0.01"
            min="0"
            value={values.price}
            onChange={(e) => handleChange("price", e.target.value)}
            required
            className="form-input"
          />
        </Field>
      </div>

      <Field label="Descripción">
        <textarea
          value={values.description}
          onChange={(e) => handleChange("description", e.target.value)}
          rows={3}
          className="form-input"
        />
      </Field>

      <Field label="Imágenes (una URL por línea)">
        <textarea
          value={imagesText}
          onChange={(e) => setImagesText(e.target.value)}
          rows={3}
          placeholder="https://..."
          className="form-input font-mono text-sm"
        />
      </Field>

      {error ? (
        <p className="rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </p>
      ) : null}

      <div className="flex items-center justify-end gap-2">
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-[var(--color-border)]"
            style={{ borderColor: "var(--color-border)" }}
          >
            Cancelar
          </button>
        ) : null}
        <button
          type="submit"
          disabled={submitting}
          className="rounded-md px-4 py-2 text-sm font-medium disabled:opacity-60"
          style={{
            backgroundColor: "var(--color-accent)",
            color: "var(--color-accent-fg)",
          }}
        >
          {submitting ? "Guardando..." : initialValue ? "Actualizar" : "Crear producto"}
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium opacity-80">
        {label}
        {required ? <span className="ml-1 text-red-500">*</span> : null}
      </span>
      {children}
    </label>
  );
}
