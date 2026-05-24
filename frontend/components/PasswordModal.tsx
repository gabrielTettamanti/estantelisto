"use client";

import { FormEvent, useState } from "react";
import { X } from "lucide-react";
import { auth } from "@/lib/api";

export default function PasswordModal({ onClose }: { onClose: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (next.length < 6) {
      setError("La nueva contraseña debe tener al menos 6 caracteres.");
      return;
    }
    if (next !== confirm) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setSubmitting(true);
    try {
      await auth.changePassword(current, next);
      setDone(true);
      setTimeout(onClose, 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cambiar la contraseña");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        className="w-full max-w-sm rounded-lg border p-6 shadow-lg"
        style={{
          backgroundColor: "var(--color-bg-elevated)",
          borderColor: "var(--color-border)",
        }}
      >
        <div className="mb-4 flex items-start justify-between">
          <h2 className="text-base font-semibold">Cambiar contraseña</h2>
          <button onClick={onClose} className="rounded-md p-1 hover:bg-[var(--color-border)]">
            <X className="h-4 w-4" />
          </button>
        </div>

        {done ? (
          <p className="rounded border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-700 dark:border-green-900/50 dark:bg-green-950/40 dark:text-green-300">
            Contraseña actualizada.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <label className="block">
              <span className="mb-1 block text-xs font-medium opacity-80">
                Contraseña actual
              </span>
              <input
                type="password"
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                required
                autoFocus
                className="form-input"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium opacity-80">
                Nueva contraseña
              </span>
              <input
                type="password"
                value={next}
                onChange={(e) => setNext(e.target.value)}
                required
                minLength={6}
                className="form-input"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium opacity-80">
                Confirmar nueva contraseña
              </span>
              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
                minLength={6}
                className="form-input"
              />
            </label>

            {error ? (
              <p className="rounded border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                {error}
              </p>
            ) : null}

            <div className="flex justify-end gap-2 pt-1">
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
                {submitting ? "Guardando..." : "Guardar"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
