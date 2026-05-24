# Sistema de Inventario

Aplicación full-stack de control de inventario con autenticación, registro de movimientos, búsqueda, modo claro/oscuro y dashboard de estadísticas.

## Stack

- **Backend**: Go 1.22+ · Fiber v2.52 · GORM 1.25 · JWT (golang-jwt/jwt v5) · bcrypt
- **Frontend**: Next.js 16 (App Router) · React 19 · TypeScript 6 · Tailwind CSS 4 · recharts · lucide-react
- **Base de datos**: PostgreSQL 17 (vía Docker Compose)
- **Package manager (frontend)**: pnpm 11+

## Estructura

```
.
├── backend/            # API REST en Go (puerto 8080)
│   ├── internal/
│   │   ├── auth/          # JWT helpers
│   │   ├── database/      # Conexión + auto-migrate + seed admin
│   │   ├── handlers/      # auth, users, product, movements, stats
│   │   ├── middleware/    # RequireAuth, RequireAdmin
│   │   ├── models/        # User, Product, Movement
│   │   └── routes/        # Mapeo de rutas
│   ├── main.go
│   └── .env(.example)
├── frontend/           # App Next.js (puerto 3000)
│   ├── app/
│   │   ├── page.tsx           # Productos
│   │   ├── login/page.tsx     # Login
│   │   ├── dashboard/page.tsx # Dashboard
│   │   ├── movements/page.tsx # Historial de movimientos
│   │   └── users/page.tsx     # ABM de usuarios (admin)
│   ├── components/
│   │   ├── AppShell.tsx       # Layout con header + nav
│   │   ├── AuthProvider.tsx   # Contexto de auth (login/logout/refresh)
│   │   ├── ThemeProvider.tsx  # Light/dark con localStorage + system
│   │   ├── ProductForm.tsx, ProductTable.tsx, MovementModal.tsx
│   └── lib/api.ts             # Cliente HTTP tipado
├── docker-compose.yml
└── README.md
```

## Prerrequisitos

- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- [Go 1.22+](https://go.dev/dl/) (probado con 1.26.3)
- [Node.js 20+](https://nodejs.org/)
- [pnpm 11+](https://pnpm.io/installation) — instalación rápida:
  ```powershell
  iwr https://get.pnpm.io/install.ps1 -UseBasicParsing | iex
  ```

## 1. Base de datos

```bash
docker compose up -d
```

Levanta Postgres 17 con:

| dato       | valor       |
| ---------- | ----------- |
| usuario    | `inventory` |
| contraseña | `inventory` |
| base       | `inventory` |
| puerto     | `5432`      |

Para borrar todo (vol incluido): `docker compose down -v`.

## 2. Backend

```bash
cd backend
go mod tidy   # solo la primera vez
go run .
```

Escucha en `http://localhost:8080`. En la primera ejecución crea automáticamente un usuario admin a partir de `.env`:

```
ADMIN_USERNAME=admin
ADMIN_EMAIL=admin@local
ADMIN_PASSWORD=admin1234
```

> **Cambiá `JWT_SECRET` y `ADMIN_PASSWORD`** antes de exponer la app.

### Endpoints

#### Auth (público)
- `POST /api/auth/login` — body `{username, password}`; setea cookies httpOnly (access 15 min + refresh 7 d).
- `POST /api/auth/refresh` — rota access + refresh.
- `POST /api/auth/logout` — limpia cookies.

#### Protegidos (cookie `access_token` o `Authorization: Bearer ...`)
- `GET  /api/auth/me`
- `GET  /api/products?search=...`
- `POST /api/products`
- `PUT  /api/products/:id`
- `DELETE /api/products/:id`
- `GET  /api/products/:id/movements`
- `POST /api/products/:id/movements` — body `{type, quantity, unit_cost?, unit_price?, is_sale?, reason?}`
- `GET  /api/movements?type=&is_sale=&limit=`
- `GET  /api/stats/dashboard?range=30`

#### Admin
- `GET    /api/users`
- `POST   /api/users` — body `{username, email, password, role}`
- `DELETE /api/users/:id`

### Modelo de movimientos

Cada cambio de stock se registra en `movements`:

| type     | qty_delta | uso                                |
| -------- | --------- | ---------------------------------- |
| `in`     | +N        | Ingreso de mercadería (compra)    |
| `out`    | -N        | Salida (con `is_sale=true` cuenta como venta para ganancias) |
| `create` | +qty      | Auto-generado al crear el producto |
| `edit`   | delta     | Auto-generado al editar campos     |
| `delete` | -qty      | Auto-generado al borrar producto   |

Cada movimiento guarda `unit_cost` y `unit_price` del instante → permite calcular ganancias aun cuando los precios cambien después.

## 3. Frontend

```bash
cd frontend
pnpm install
pnpm dev
```

`http://localhost:3000` → te redirige a `/login`.

### Features

- 🔐 Sesión con JWT en cookie httpOnly. Refresh automático al volver al tab. **7 días** de duración (con sliding window).
- 🌓 Modo claro / oscuro persistido en localStorage + autodetección del sistema.
- 🔎 Buscador en tiempo real por nombre, código o código de barras.
- 📦 Productos con `cost` (precio costo) + `price` (precio venta).
- 📊 Dashboard con KPIs (stock, ventas, ganancia, margen), gráfico de barras (recharts) y top productos.
- 📝 Historial completo de movimientos con filtros por tipo.
- 👥 ABM de usuarios solo para admins.

### Configuración

`frontend/.env.local`:
```
NEXT_PUBLIC_API_URL=http://localhost:8080/api
```

`frontend/.npmrc`:
```
verify-deps-before-run=false
auto-install-peers=true
```

## Flujo de uso

1. `docker compose up -d`
2. `cd backend && go run .` (en otra terminal)
3. `cd frontend && pnpm dev` (en otra terminal)
4. Abrir `http://localhost:3000`
5. Login con `admin / admin1234`
6. Crear productos → cargar movimientos → ver dashboard

## Notas de seguridad

- Cambiá `JWT_SECRET` por una cadena aleatoria larga (`openssl rand -base64 64`).
- En producción seteá `COOKIE_SECURE=true` (requiere HTTPS).
- Cambiá `ADMIN_PASSWORD` después del primer login.
