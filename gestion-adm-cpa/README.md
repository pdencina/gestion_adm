# Gestión ADM CPA

Plataforma de gestión administrativa centralizada para CPA.

## Stack Tecnológico

- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS (tema oscuro), Framer Motion, Recharts, Zustand
- **Backend**: Next.js API Routes (serverless), Supabase (PostgreSQL + Auth + Storage + Realtime)
- **Seguridad**: Row Level Security (RLS) para aislamiento de datos por rol

## Módulos

| Módulo | Descripción |
|--------|-------------|
| Dashboard | Vista general con métricas y gráficos |
| Voluntarios | Fichas, equipos, puntos de siembra |
| Calendario | Turnos y servicios de equipos |
| Organigrama | Estructura jerárquica |
| Stock | Inventario (general, aguas, merchandising) |
| Pedidos | Gestión de pedidos a proveedores |
| Mesa de Café | Registro de servicio |

## Roles

- **Admin**: Acceso total
- **Pastor**: Acceso total (equivalente a admin)
- **Líder**: Gestión de su equipo, stock, pedidos, calendario
- **Voluntario**: Vista de su información, calendario asignado

## Setup

### 1. Instalar dependencias

```bash
cd gestion-adm-cpa
npm install
```

### 2. Crear proyecto en Supabase

1. Ir a [supabase.com](https://supabase.com) y crear un nuevo proyecto
2. Copiar la URL del proyecto y la anon key

### 3. Configurar variables de entorno

```bash
cp .env.local.example .env.local
```

Editar `.env.local` con tus credenciales de Supabase:

```
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key
SUPABASE_SERVICE_ROLE_KEY=tu-service-role-key
```

### 4. Ejecutar migraciones

En el SQL Editor de Supabase, ejecutar las migraciones en orden:

1. `supabase/migrations/001_create_profiles.sql`
2. `supabase/migrations/002_create_equipos_voluntarios.sql`
3. `supabase/migrations/003_create_calendario.sql`
4. `supabase/migrations/004_create_organigrama.sql`
5. `supabase/migrations/005_create_stock.sql`
6. `supabase/migrations/006_create_pedidos.sql`
7. `supabase/migrations/007_create_mesa_cafe.sql`

### 5. Crear usuario admin inicial

En el SQL Editor de Supabase, después de registrar tu primer usuario:

```sql
UPDATE profiles SET role = 'admin' WHERE email = 'tu@email.com';
```

### 6. Iniciar desarrollo

```bash
npm run dev
```

Abrir [http://localhost:3000](http://localhost:3000)

## Estructura del Proyecto

```
src/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── (dashboard)/
│   │   ├── calendario/page.tsx
│   │   ├── mesa-cafe/page.tsx
│   │   ├── organigrama/page.tsx
│   │   ├── pedidos/page.tsx
│   │   ├── stock/page.tsx
│   │   ├── voluntarios/page.tsx
│   │   ├── layout.tsx
│   │   └── page.tsx (Dashboard)
│   ├── globals.css
│   └── layout.tsx
├── components/
│   ├── layout/
│   │   ├── header.tsx
│   │   └── sidebar.tsx
│   └── ui/ (componentes reutilizables)
├── lib/
│   ├── supabase/
│   │   ├── client.ts
│   │   ├── middleware.ts
│   │   └── server.ts
│   └── utils.ts
├── store/
│   ├── auth-store.ts
│   └── ui-store.ts
├── types/
│   └── database.ts
└── middleware.ts
```

## Próximos pasos

1. ✅ Estructura base + autenticación
2. ⬜ Módulo Voluntarios (CRUD completo)
3. ⬜ Módulo Calendario
4. ⬜ Módulo Stock
5. ⬜ Módulo Pedidos
6. ⬜ Módulo Mesa de Café
7. ⬜ Módulo Organigrama
8. ⬜ Dashboard con datos reales (Recharts)
9. ⬜ Multi-campus (escalabilidad futura)
