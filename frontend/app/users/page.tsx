"use client";

import { FormEvent, useEffect, useState } from "react";
import { Pencil, Trash2, UserPlus } from "lucide-react";
import AppShell from "@/components/AppShell";
import { useAuth } from "@/components/AuthProvider";
import UserEditModal from "@/components/UserEditModal";
import { users as usersApi, type User, type UserRole } from "@/lib/api";

export default function UsersPage() {
  return (
    <AppShell>
      <UsersView />
    </AppShell>
  );
}

function UsersView() {
  const { user } = useAuth();
  const [items, setItems] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // form state
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("user");
  const [submitting, setSubmitting] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);

  const refresh = async () => {
    setLoading(true);
    try {
      const data = await usersApi.list();
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  if (user && user.role !== "admin") {
    return (
      <div className="rounded-lg border p-6 text-sm opacity-70" style={{ borderColor: "var(--color-border)" }}>
        No tenés permisos para ver esta página.
      </div>
    );
  }

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await usersApi.create({ username, email, password, role });
      setUsername("");
      setEmail("");
      setPassword("");
      setRole("user");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (target: User) => {
    if (!confirm(`¿Eliminar usuario "${target.username}"?`)) return;
    try {
      await usersApi.remove(target.id);
      await refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error al eliminar");
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">Usuarios</h1>
        <p className="text-sm opacity-60">
          Gestión de cuentas con acceso al sistema.
        </p>
      </header>

      <section
        className="rounded-lg border p-5 shadow-sm"
        style={{
          backgroundColor: "var(--color-bg-elevated)",
          borderColor: "var(--color-border)",
        }}
      >
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
          <UserPlus className="h-4 w-4" /> Crear usuario
        </h2>
        <form
          onSubmit={handleCreate}
          className="grid grid-cols-1 gap-3 sm:grid-cols-5"
        >
          <input
            placeholder="Usuario"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            className="form-input"
          />
          <input
            placeholder="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="form-input"
          />
          <input
            placeholder="Contraseña (min 6)"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            className="form-input"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className="form-input"
          >
            <option value="user">user</option>
            <option value="admin">admin</option>
          </select>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md px-4 py-2 text-sm font-medium disabled:opacity-60"
            style={{
              backgroundColor: "var(--color-accent)",
              color: "var(--color-accent-fg)",
            }}
          >
            {submitting ? "..." : "Crear"}
          </button>
        </form>
        {error ? (
          <p className="mt-3 rounded border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </p>
        ) : null}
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
                <th className="px-4 py-3">Usuario</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Rol</th>
                <th className="px-4 py-3">Creado</th>
                <th className="px-4 py-3 text-right"></th>
              </tr>
            </thead>
            <tbody>
              {items.map((u) => (
                <tr
                  key={u.id}
                  className="border-t"
                  style={{ borderColor: "var(--color-border)" }}
                >
                  <td className="px-4 py-2 font-medium">{u.username}</td>
                  <td className="px-4 py-2 opacity-80">{u.email}</td>
                  <td className="px-4 py-2 text-xs uppercase opacity-70">
                    {u.role}
                  </td>
                  <td className="px-4 py-2 text-xs opacity-70">
                    {new Date(u.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <div className="flex justify-end gap-1">
                      <button
                        onClick={() => setEditing(u)}
                        title="Editar"
                        className="rounded-md border p-1.5 hover:bg-[var(--color-border)]"
                        style={{ borderColor: "var(--color-border)" }}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      {u.id !== user?.id ? (
                        <button
                          onClick={() => handleDelete(u)}
                          title="Eliminar"
                          className="rounded-md border p-1.5 text-red-600 hover:bg-[var(--color-border)] dark:text-red-400"
                          style={{ borderColor: "var(--color-border)" }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      ) : (
                        <span className="self-center px-1.5 text-xs opacity-50">(vos)</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing ? (
        <UserEditModal
          user={editing}
          onClose={() => setEditing(null)}
          onSaved={refresh}
        />
      ) : null}
    </div>
  );
}
