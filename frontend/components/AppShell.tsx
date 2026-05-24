"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Boxes,
  ChevronDown,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Moon,
  Package,
  Sun,
  Users,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { useTheme } from "@/components/ThemeProvider";
import PasswordModal from "@/components/PasswordModal";

const NAV = [
  { href: "/", label: "Productos", icon: Package },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/movements", label: "Movimientos", icon: Boxes },
  { href: "/users", label: "Usuarios", icon: Users, adminOnly: true },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const { resolved, toggle } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener("mousedown", onClick);
    return () => window.removeEventListener("mousedown", onClick);
  }, [menuOpen]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm opacity-60">
        Cargando...
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="flex min-h-screen flex-col">
      <header
        className="sticky top-0 z-10 border-b backdrop-blur"
        style={{
          borderColor: "var(--color-border)",
          backgroundColor: "color-mix(in srgb, var(--color-bg) 80%, transparent)",
        }}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-3">
          <Link href="/" className="flex items-center gap-2 text-base font-semibold">
            <Package className="h-5 w-5" />
            <span>Inventario</span>
          </Link>

          <nav className="flex items-center gap-1">
            {NAV.filter((n) => !n.adminOnly || user.role === "admin").map((item) => {
              const Active = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition ${
                    Active
                      ? "bg-[var(--color-fg)] text-[var(--color-bg)]"
                      : "hover:bg-[var(--color-border)]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={toggle}
              className="rounded-md p-2 hover:bg-[var(--color-border)]"
              title={resolved === "dark" ? "Modo claro" : "Modo oscuro"}
            >
              {resolved === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-1.5 rounded-md border px-2 py-1.5 text-sm hover:bg-[var(--color-border)]"
                style={{ borderColor: "var(--color-border)" }}
              >
                <div className="text-right text-xs hidden sm:block">
                  <div className="font-medium leading-tight">{user.username}</div>
                  <div className="opacity-60 leading-tight">{user.role}</div>
                </div>
                <ChevronDown className="h-3.5 w-3.5 opacity-60" />
              </button>
              {menuOpen ? (
                <div
                  className="absolute right-0 top-full z-20 mt-1 w-48 rounded-md border shadow-lg"
                  style={{
                    backgroundColor: "var(--color-bg-elevated)",
                    borderColor: "var(--color-border)",
                  }}
                >
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      setShowPassword(true);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-[var(--color-border)]"
                  >
                    <KeyRound className="h-4 w-4" />
                    Cambiar contraseña
                  </button>
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      logout().then(() => router.replace("/login"));
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-[var(--color-border)]"
                  >
                    <LogOut className="h-4 w-4" />
                    Cerrar sesión
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-8">{children}</main>

      {showPassword ? <PasswordModal onClose={() => setShowPassword(false)} /> : null}
    </div>
  );
}
