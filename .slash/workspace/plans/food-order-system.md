---
created: 2026-04-11T00:00:00Z
last_updated: 2026-04-11T00:00:00Z
type: spec
change_id: food-order-system
status: in_progress
trigger: 'Build a complete food ordering system with admin menu/table/order management and customer-facing ordering UI'
---

# Plan: Food Order System

## Background & Research

### Current Schema State (ALREADY DONE)

The 5 new tables have already been added to `app/db/schema.ts` (lines 119-161). The migration generation and run is still needed.

- File: `app/db/schema.ts` lines 119-161 — new tables already present:

```ts
export const menuCategories = sqliteTable('menu_category', (d) => ({
  id: d.integer({ mode: 'number' }).primaryKey({ autoIncrement: true }),
  name: d.text({ length: 100 }).notNull(),
  sortOrder: d.integer({ mode: 'number' }).default(0).notNull(),
  createdAt: d
    .integer({ mode: 'number' })
    .default(sql`(unixepoch())`)
    .notNull(),
}));

export const menuItems = sqliteTable('menu_item', (d) => ({
  id: d.integer({ mode: 'number' }).primaryKey({ autoIncrement: true }),
  categoryId: d
    .integer({ mode: 'number' })
    .notNull()
    .references(() => menuCategories.id),
  name: d.text({ length: 200 }).notNull(),
  description: d.text({ length: 500 }),
  price: d.integer({ mode: 'number' }).notNull(),
  imagePath: d.text({ length: 500 }),
  isAvailable: d.integer({ mode: 'boolean' }).default(true).notNull(),
  sortOrder: d.integer({ mode: 'number' }).default(0).notNull(),
  createdAt: d
    .integer({ mode: 'number' })
    .default(sql`(unixepoch())`)
    .notNull(),
}));

export const tables = sqliteTable('table', (d) => ({
  id: d.integer({ mode: 'number' }).primaryKey({ autoIncrement: true }),
  name: d.text({ length: 100 }).notNull(),
  accessCode: d.text({ length: 20 }).notNull().unique(),
  createdAt: d
    .integer({ mode: 'number' })
    .default(sql`(unixepoch())`)
    .notNull(),
}));

export const orders = sqliteTable('order', (d) => ({
  id: d.integer({ mode: 'number' }).primaryKey({ autoIncrement: true }),
  tableId: d
    .integer({ mode: 'number' })
    .notNull()
    .references(() => tables.id),
  status: d.text({ length: 20 }).notNull().default('pending'),
  totalAmount: d.integer({ mode: 'number' }).notNull().default(0),
  createdAt: d
    .integer({ mode: 'number' })
    .default(sql`(unixepoch())`)
    .notNull(),
}));

export const orderItems = sqliteTable('order_item', (d) => ({
  id: d.integer({ mode: 'number' }).primaryKey({ autoIncrement: true }),
  orderId: d
    .integer({ mode: 'number' })
    .notNull()
    .references(() => orders.id),
  menuItemId: d
    .integer({ mode: 'number' })
    .notNull()
    .references(() => menuItems.id),
  quantity: d.integer({ mode: 'number' }).notNull().default(1),
  unitPrice: d.integer({ mode: 'number' }).notNull(),
  note: d.text({ length: 500 }),
}));
```

### Existing Route Pattern

- File: `app/routes.ts` lines 1-6:

```ts
import { type RouteConfig, index, route } from '@react-router/dev/routes';

export default [
  index('routes/_index.tsx'),
  route('api/auth/*', 'routes/api.auth.$.ts'),
] satisfies RouteConfig;
```

### Existing Loader/Action Pattern

- File: `app/routes/_index.tsx` — canonical example of loader + action + component:

```ts
import { useState } from 'react';
import { useFetcher, type MetaFunction } from 'react-router';
import { desc, eq } from 'drizzle-orm';

import { db } from '~/lib/db.server';
import { todos } from '~/db/schema';
import { Button } from '~/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '~/components/ui/card';
import { Checkbox } from '~/components/ui/checkbox';
import { Input } from '~/components/ui/input';

import type { Route } from './+types/_index';

export const meta: MetaFunction = () => [
  { title: 'Todo List' },
  { name: 'description', content: 'Simple todo list app' },
];

export function loader() {
  const allTodos = db.select().from(todos).orderBy(desc(todos.createdAt)).all();
  return { todos: allTodos };
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const intent = formData.get('intent');

  switch (intent) {
    case 'create': {
      const text = formData.get('text');
      if (typeof text === 'string' && text.trim().length > 0) {
        db.insert(todos).values({ text: text.trim() }).run();
      }
      break;
    }
    // ... toggle, delete cases ...
  }
  return { ok: true };
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const [text, setText] = useState('');
  const fetcher = useFetcher();
  // ... UI rendering ...
}
```

### Database Connection

- File: `app/lib/db.server.ts`:

```ts
import { Database } from 'bun:sqlite';
import { drizzle } from 'drizzle-orm/bun-sqlite';
import * as schema from '~/db/schema';

const databasePath = process.env.DATABASE_URL ?? 'sqlite.db';
const sqlite = new Database(databasePath, { create: true });
sqlite.exec('PRAGMA journal_mode = WAL;');
sqlite.exec('PRAGMA foreign_keys = ON;');

export const db = drizzle(sqlite, { schema });
```

### Auth Configuration

- File: `app/lib/auth.server.ts`:

```ts
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { db } from '~/lib/db.server';
import { getBetterAuthTrustedOrigins } from '~/lib/trusted-origins.server';

export const auth = betterAuth({
  trustedOrigins: getBetterAuthTrustedOrigins(),
  database: drizzleAdapter(db, { provider: 'sqlite' }),
  emailAndPassword: { enabled: true },
  // optional GitHub OAuth...
});

export type Session = typeof auth.$Infer.Session;
```

- File: `app/lib/auth-client.ts`:

```ts
import { createAuthClient } from 'better-auth/react';
export const authClient = createAuthClient();
export type Session = typeof authClient.$Infer.Session;
```

### Auth API Route

- File: `app/routes/api.auth.$.ts`:

```ts
import { auth } from '~/lib/auth.server';
import type { Route } from './+types/api.auth.$';

export async function loader({ request }: Route.LoaderArgs) {
  return auth.handler(request);
}

export async function action({ request }: Route.ActionArgs) {
  return auth.handler(request);
}
```

### Root Layout & Middleware

- File: `app/root.tsx`:

```ts
import { Links, Meta, Outlet, Scripts, ScrollRestoration, isRouteErrorResponse } from 'react-router';
import type { MiddlewareFunction } from 'react-router';
import { applyOpenCorsToHeaders } from '~/lib/open-cors';
import './styles/globals.css';

const openCorsMiddleware: MiddlewareFunction = async ({ request }, next) => {
  // CORS preflight handling + header application
  const response = (await next()) as Response;
  // ...
};

export const middleware = [openCorsMiddleware];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>...</head>
      <body className="bg-background text-foreground antialiased">
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}
```

### Drizzle Kit Config

- File: `drizzle.config.ts`:

```ts
import { defineConfig } from 'drizzle-kit';
export default defineConfig({
  schema: './app/db/schema.ts',
  out: './drizzle',
  dialect: 'sqlite',
  dbCredentials: { url: 'sqlite.db' },
});
```

### Available shadcn/ui Components (56 total)

Key components for this feature: `button`, `card`, `badge`, `dialog`, `drawer`, `input`, `label`, `select`, `sheet`, `sidebar`, `table`, `tabs`, `textarea`, `separator`, `scroll-area`, `dropdown-menu`, `skeleton`, `spinner`, `sonner` (toasts), `empty`.

### Key Conventions

- **Server files**: use `.server.ts` suffix (e.g., `db.server.ts`, `auth.server.ts`)
- **Route types**: import from `./+types/{routefilename}` (auto-generated)
- **DB access**: `import { db } from '~/lib/db.server'`
- **Schema access**: `import { tableName } from '~/db/schema'`
- **UI imports**: `import { Component } from '~/components/ui/component-name'`
- **Utility**: `import { cn } from '~/lib/utils'` for class merging
- **Prices**: stored as integers (cents) in DB, display as formatted currency in UI
- **Status enum**: `'pending' | 'preparing' | 'ready' | 'completed' | 'cancelled'`
- **Fetcher pattern**: use `useFetcher()` for mutations that don't navigate
- **Route config**: `route(path, file)` in `app/routes.ts`

---

## Testing Plan (TDD — tests first)

> Note: The project uses Vitest. Tests go in a `tests/` directory or co-located as `*.test.ts`.

- [ ] 1.T1 Create `tests/db/food-order-schema.test.ts` — test that all 5 new tables (menu_categories, menu_items, tables, orders, order_items) can be inserted into, queried, and that foreign key constraints work (e.g., inserting an order_item with invalid orderId fails). Use an in-memory SQLite DB with Drizzle for isolation.
- [ ] 1.T2 Create `tests/routes/admin-menu.test.ts` — test the admin menu route's loader returns categories + items, and actions handle create/update/delete for categories and items. Mock or use test DB.
- [ ] 1.T3 Create `tests/routes/admin-tables.test.ts` — test the admin tables route's loader returns tables, action creates table with auto-generated accessCode, and delete works.
- [ ] 1.T4 Create `tests/routes/order.test.ts` — test the customer order route's loader validates tableCode and returns menu grouped by category. Test action creates order + order_items with correct totalAmount.
- [ ] 1.T5 Create `tests/routes/admin-orders.test.ts` — test the admin orders route's loader returns orders with items and table info joined. Test status update actions for all valid transitions and reject invalid ones.

---

## Implementation Plan

### Phase 1: Database Schema & Migration

- [ ] 1.1 Schema tables are already added to `app/db/schema.ts` (lines 119-161). **Verify** the 5 tables exist: `menuCategories`, `menuItems`, `tables`, `orders`, `orderItems`. No code changes needed if already present.
- [ ] 1.2 Run `bunx drizzle-kit generate` to create migration SQL files in `./drizzle/` directory. Then run `bunx drizzle-kit push` to apply the schema to `sqlite.db`. Verify tables exist.
- [ ] 1.3 Create directory `public/uploads/menu/` for menu item image storage. Add a `.gitkeep` file inside so the directory is tracked by git.

### Phase 2: Admin Menu Management (`/admin/menu`)

- [ ] 2.1 Create route file `app/routes/admin.menu.tsx` with:
  - **Loader**: Query all categories (`db.select().from(menuCategories).orderBy(asc(menuCategories.sortOrder)).all()`) and all menu items (`db.select().from(menuItems).orderBy(asc(menuItems.sortOrder)).all()`). Return `{ categories, items }`.
  - **Action**: Parse `intent` from FormData. Handle intents:
    - `create-category`: insert into `menuCategories` with `name` and `sortOrder`
    - `update-category`: update `menuCategories` by id with `name` and `sortOrder`
    - `delete-category`: delete from `menuCategories` where id matches (cascade check: reject if items exist)
    - `create-item`: insert into `menuItems` with `categoryId`, `name`, `description`, `price` (parse as integer cents), `isAvailable`, `sortOrder`. Handle image upload separately (see 2.4).
    - `update-item`: update `menuItems` by id
    - `delete-item`: delete from `menuItems` where id matches. Also delete associated image file if `imagePath` exists.
    - `toggle-availability`: update `menuItems` set `isAvailable` to opposite
  - **Imports**: `import type { Route } from './+types/admin.menu'`
  - **DB imports**: `import { db } from '~/lib/db.server'`, `import { menuCategories, menuItems } from '~/db/schema'`
  - **ORM imports**: `import { eq, asc } from 'drizzle-orm'`

- [ ] 2.2 In the same `app/routes/admin.menu.tsx`, build the **Category CRUD UI**:
  - Use `Tabs` component with two tabs: "Categories" and "Menu Items"
  - Categories tab: `Table` listing categories (columns: Name, Sort Order, Actions)
  - "Add Category" button opens a `Dialog` with `Input` for name, `Input` for sortOrder
  - Edit button on each row opens same `Dialog` pre-filled
  - Delete button with confirmation `AlertDialog`
  - All mutations via `useFetcher()` with hidden `intent` field
  - Components: `Table, TableHeader, TableBody, TableRow, TableHead, TableCell`, `Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter`, `Button`, `Input`, `Label`

- [ ] 2.3 In the same `app/routes/admin.menu.tsx`, build the **Menu Item CRUD UI**:
  - Menu Items tab: Card grid or Table listing items grouped/filtered by category
  - Each item shows: name, category, price (formatted as currency), availability badge, image thumbnail
  - "Add Item" button opens `Dialog` with fields: category `Select`, name `Input`, description `Textarea`, price `Input` (type=number, step=0.01 — convert to cents on submit), image `Input` (type=file), isAvailable `Checkbox`, sortOrder `Input`
  - Edit and Delete buttons per item (same Dialog pattern)
  - Use `Badge` for availability status (green=available, red=unavailable)
  - Components: `Card, CardContent, CardHeader, CardTitle`, `Dialog`, `Select, SelectTrigger, SelectValue, SelectContent, SelectItem`, `Textarea`, `Badge`, `Button`, `Input`, `Label`, `Checkbox`

- [ ] 2.4 In the action handler of `app/routes/admin.menu.tsx`, implement **server-side image upload**:
  - For `create-item` and `update-item` intents, check if FormData contains a `file` entry
  - If file exists and size > 0:
    - Generate unique filename: `${crypto.randomUUID()}.${extension}` (extract extension from file.name)
    - Write file to `public/uploads/menu/{filename}` using Bun's file API: `await Bun.write(\`public/uploads/menu/${filename}\`, file)`
    - Store relative path `/uploads/menu/{filename}` in `imagePath` column
  - For `update-item`: if new image uploaded, delete old image file if it existed
  - For `delete-item`: delete image file if `imagePath` is set
  - Validate: only allow image MIME types (image/jpeg, image/png, image/webp), max 5MB

### Phase 3: Admin Table Management (`/admin/tables`)

- [ ] 3.1 Create route file `app/routes/admin.tables.tsx` with:
  - **Loader**: `db.select().from(tables).orderBy(asc(tables.name)).all()` — return `{ tables: allTables }`
  - **Action**: Parse `intent` from FormData. Handle intents:
    - `create-table`: insert into `tables` with `name` and auto-generated `accessCode` (use `crypto.randomUUID().slice(0, 8)` for short code)
    - `update-table`: update `tables` by id with `name` (accessCode is immutable after creation)
    - `delete-table`: delete from `tables` where id matches (reject if active orders exist for this table)
    - `regenerate-code`: update `tables` by id with new `accessCode`
  - **Imports**: same pattern as admin.menu — `import type { Route } from './+types/admin.tables'`

- [ ] 3.2 In the same `app/routes/admin.tables.tsx`, build the **Table CRUD UI**:
  - `Table` component listing all restaurant tables (columns: Name, Access Code, Order URL, Actions)
  - "Add Table" button opens `Dialog` with `Input` for table name
  - Each row shows:
    - Table name (editable via edit Dialog)
    - Access code displayed in a monospace `Badge`
    - Full order URL: `{origin}/order/{accessCode}` — with a "Copy" `Button` using `navigator.clipboard.writeText()`
    - "Regenerate Code" button (with confirmation)
    - Edit / Delete buttons
  - Components: `Table, TableHeader, TableBody, TableRow, TableHead, TableCell`, `Dialog`, `Badge`, `Button`, `Input`, `Label`
  - Use `sonner` toast for copy-to-clipboard feedback: `import { toast } from 'sonner'`

### Phase 4: Customer Menu & Ordering (`/order/:tableCode`)

- [ ] 4.1 Create route file `app/routes/order.$tableCode.tsx` with:
  - **Loader**:
    - Extract `tableCode` from `params.tableCode`
    - Query table: `db.select().from(tables).where(eq(tables.accessCode, tableCode)).get()`
    - If table not found, throw `new Response('Table not found', { status: 404 })`
    - Query available menu items with categories: `db.select().from(menuItems).where(eq(menuItems.isAvailable, true)).orderBy(asc(menuItems.sortOrder)).all()` and `db.select().from(menuCategories).orderBy(asc(menuCategories.sortOrder)).all()`
    - Return `{ table, categories, items }`
  - **Imports**: `import type { Route } from './+types/order.$tableCode'`

- [ ] 4.2 In `app/routes/order.$tableCode.tsx`, build the **mobile-first menu display**:
  - Top header: "Order from Table {name}"
  - `Tabs` component for category navigation (horizontal scrollable on mobile)
  - Each tab shows items in that category as a card list
  - Each item card shows: image (if imagePath exists, else placeholder), name, description, price formatted as `$X.XX`
  - "Add to Cart" button on each item card
  - Components: `Tabs, TabsList, TabsTrigger, TabsContent`, `Card, CardContent`, `Button`, `Badge`, `ScrollArea`
  - Responsive: single column on mobile, 2-column grid on tablet+
  - Use `aspect-ratio` component for consistent image sizing

- [ ] 4.3 In `app/routes/order.$tableCode.tsx`, implement **client-side cart state**:
  - Define cart item type: `{ menuItemId: number; name: string; price: number; quantity: number; note: string }`
  - Use `useState<CartItem[]>([])` for cart state
  - Helper functions (defined inside component or extracted):
    - `addToCart(item)`: if item exists, increment quantity; else push new entry with quantity=1
    - `removeFromCart(menuItemId)`: filter out item
    - `updateQuantity(menuItemId, quantity)`: update quantity, remove if 0
    - `updateNote(menuItemId, note)`: update note field
    - `cartTotal`: computed as `cart.reduce((sum, item) => sum + item.price * item.quantity, 0)`
    - `cartCount`: computed as `cart.reduce((sum, item) => sum + item.quantity, 0)`
  - Floating cart button at bottom of screen showing item count and total: `Button` with `Badge` overlay

- [ ] 4.4 In `app/routes/order.$tableCode.tsx`, build the **cart review sheet/drawer**:
  - Use `Sheet` component (slides up from bottom on mobile)
  - Trigger: the floating cart button from 4.3
  - Sheet content:
    - List of cart items with: name, unit price, quantity controls (+/- buttons), note `Input`, remove button
    - Subtotal display at bottom
    - "Place Order" `Button` (disabled if cart is empty)
  - On "Place Order" click: submit via `useFetcher()` with `method: 'POST'`
    - Serialize cart as JSON string in a hidden form field: `<input type="hidden" name="cart" value={JSON.stringify(cart)} />`
    - Include `intent: 'place-order'` and `tableId`
  - On successful submission: clear cart state, show success toast, close sheet
  - Components: `Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter`, `Button`, `Input`, `Separator`

- [ ] 4.5 In `app/routes/order.$tableCode.tsx` action, implement **order submission**:
  - **Action handler**:
    - Parse `intent` from FormData — handle `place-order`
    - Parse `cart` JSON from FormData: `JSON.parse(formData.get('cart') as string)`
    - Parse `tableId` from FormData
    - Validate: cart must be non-empty array, each item must have menuItemId, quantity > 0
    - Verify all menuItemIds exist and are available by querying DB
    - Calculate `totalAmount` as sum of `unitPrice * quantity` for all items
    - Insert order: `db.insert(orders).values({ tableId, status: 'pending', totalAmount }).run()` — capture inserted ID via `.returning()` or query `last_insert_rowid()`
    - Insert order items: `db.insert(orderItems).values(cartItems.map(item => ({ orderId, menuItemId: item.menuItemId, quantity: item.quantity, unitPrice: item.price, note: item.note || null }))).run()`
    - Return `{ ok: true, orderId }`

### Phase 5: Order Dashboard (`/admin/orders`)

- [ ] 5.1 Create route file `app/routes/admin.orders.tsx` with:
  - **Loader**:
    - Query orders with table info using a join or separate queries:
    ```ts
    const allOrders = db
      .select({
        order: orders,
        tableName: tables.name,
      })
      .from(orders)
      .leftJoin(tables, eq(orders.tableId, tables.id))
      .orderBy(desc(orders.createdAt))
      .all();
    ```

    - For each order, query its items with menu item names:
    ```ts
    const allOrderItems = db
      .select({
        orderItem: orderItems,
        menuItemName: menuItems.name,
      })
      .from(orderItems)
      .leftJoin(menuItems, eq(orderItems.menuItemId, menuItems.id))
      .all();
    ```

    - Group orderItems by orderId in JS, attach to each order
    - Return `{ orders: ordersWithItems }`
  - **Imports**: `import type { Route } from './+types/admin.orders'`

- [ ] 5.2 In `app/routes/admin.orders.tsx`, build the **dashboard UI**:
  - Status columns or list view: each order displayed as a `Card`
  - Card shows: Order #{id}, Table name, timestamp (formatted), status `Badge` (color-coded: pending=yellow, preparing=blue, ready=green, completed=gray, cancelled=red)
  - Expand card to show order items list: item name, qty, unit price, line total, note
  - Total amount displayed prominently
  - Components: `Card, CardContent, CardHeader, CardTitle, CardFooter`, `Badge`, `Button`, `Separator`, `ScrollArea`

- [ ] 5.3 In `app/routes/admin.orders.tsx` action, implement **status update actions**:
  - **Action handler** with `intent: 'update-status'`:
    - Parse `orderId` and `newStatus` from FormData
    - Valid transitions: `pending→preparing`, `preparing→ready`, `ready→completed`, `any→cancelled`
    - Query current order status, validate transition is allowed
    - Update: `db.update(orders).set({ status: newStatus }).where(eq(orders.id, orderId)).run()`
    - Return `{ ok: true }`
  - UI: Each order card has status action buttons based on current status:
    - pending: "Start Preparing" button, "Cancel" button
    - preparing: "Mark Ready" button, "Cancel" button
    - ready: "Complete" button
    - completed/cancelled: no action buttons (terminal states)
  - Use `useFetcher()` for each status button

- [ ] 5.4 In `app/routes/admin.orders.tsx` component, implement **5-second polling**:
  - Use `useRevalidator()` from react-router:
    ```ts
    import { useRevalidator } from 'react-router';
    const revalidator = useRevalidator();
    useEffect(() => {
      const interval = setInterval(() => {
        if (revalidator.state === 'idle') {
          revalidator.revalidate();
        }
      }, 5000);
      return () => clearInterval(interval);
    }, [revalidator]);
    ```
  - This automatically re-runs the loader and updates the UI with fresh data

- [ ] 5.5 In `app/routes/admin.orders.tsx`, add **status filter tabs**:
  - `Tabs` component above the order list with tabs: "All", "Pending", "Preparing", "Ready", "Completed", "Cancelled"
  - Use client-side filtering with `useState` for active filter (no server round-trip needed since loader returns all orders)
  - Filter orders array in component based on selected tab
  - Show count badge on each tab: e.g., "Pending (3)"
  - Components: `Tabs, TabsList, TabsTrigger`, `Badge`

### Phase 6: Navigation & Integration

- [ ] 6.1 Update `app/routes.ts` to add all new routes:

  ```ts
  import {
    type RouteConfig,
    index,
    route,
    layout,
  } from '@react-router/dev/routes';

  export default [
    index('routes/_index.tsx'),
    route('api/auth/*', 'routes/api.auth.$.ts'),

    // Admin routes (wrapped in admin layout)
    layout('routes/admin.layout.tsx', [
      route('admin/menu', 'routes/admin.menu.tsx'),
      route('admin/tables', 'routes/admin.tables.tsx'),
      route('admin/orders', 'routes/admin.orders.tsx'),
    ]),

    // Customer-facing order route (no auth)
    route('order/:tableCode', 'routes/order.$tableCode.tsx'),
  ] satisfies RouteConfig;
  ```

- [ ] 6.2 Create `app/routes/admin.layout.tsx` — admin layout wrapper with sidebar navigation:
  - Use `Sidebar` component from shadcn (already available)
  - Sidebar links: Menu Management (`/admin/menu`), Tables (`/admin/tables`), Orders (`/admin/orders`)
  - Use `NavLink` from react-router for active state styling
  - Main content area with `<Outlet />`
  - Header with app title "Food Order Admin" and user info / sign out button
  - Components: `Sidebar, SidebarContent, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarProvider, SidebarTrigger`, `Button`, `Separator`
  - Responsive: sidebar collapsible on mobile via `SidebarTrigger`
  - Import: `import { Outlet, NavLink } from 'react-router'`

- [ ] 6.3 In `app/routes/admin.layout.tsx` loader, implement **auth guard**:
  - In the loader function:

    ```ts
    import { auth } from '~/lib/auth.server';
    import { redirect } from 'react-router';

    export async function loader({ request }: Route.LoaderArgs) {
      const session = await auth.api.getSession({ headers: request.headers });
      if (!session) {
        throw redirect('/');
      }
      return { user: session.user };
    }
    ```

  - The layout loader runs before any child route loaders, so all admin routes are protected
  - Display user name/email in sidebar header from loader data

---

## Parallelization Plan

### Batch 1 (parallel) — Schema verification + directory creation + tests

- [ ] Coder A: Tasks 1.1, 1.2, 1.3 → files: `app/db/schema.ts` (verify only), `public/uploads/menu/.gitkeep`, run drizzle-kit commands
- [ ] Coder B: Tasks 1.T1, 1.T2, 1.T3, 1.T4, 1.T5 → files: `tests/db/food-order-schema.test.ts`, `tests/routes/admin-menu.test.ts`, `tests/routes/admin-tables.test.ts`, `tests/routes/order.test.ts`, `tests/routes/admin-orders.test.ts`

### Batch 2 (parallel, after Batch 1) — Core route implementations

- [ ] Coder A: Tasks 2.1, 2.2, 2.3, 2.4 → files: `app/routes/admin.menu.tsx`
- [ ] Coder B: Tasks 3.1, 3.2 → files: `app/routes/admin.tables.tsx`
- [ ] Coder C: Tasks 4.1, 4.2, 4.3, 4.4, 4.5 → files: `app/routes/order.$tableCode.tsx`

### Batch 3 (parallel, after Batch 2) — Dashboard + navigation

- [ ] Coder A: Tasks 5.1, 5.2, 5.3, 5.4, 5.5 → files: `app/routes/admin.orders.tsx`
- [ ] Coder B: Tasks 6.1, 6.2, 6.3 → files: `app/routes.ts`, `app/routes/admin.layout.tsx`

### Dependencies

- Batch 1 must complete first: migration must run before routes can query new tables; tests provide TDD foundation.
- Batch 2 routes are independent of each other (different files, no shared modules).
- Batch 3 depends on Batch 2: `admin.orders.tsx` queries orders created by customer route; `admin.layout.tsx` wraps all admin routes and `routes.ts` references all route files.

### Risk Areas

- **`app/routes.ts`**: Modified in Batch 3 only by Coder B — no conflict risk.
- **`app/db/schema.ts`**: Only verified in Batch 1 (already has tables) — no writes needed.
- **Image upload**: File system writes to `public/uploads/menu/` — only touched by `admin.menu.tsx` action.
- **Order submission + dashboard polling**: The customer route creates orders; the dashboard route reads them. No write conflict since they operate on different rows, but integration testing should verify the full flow.
- **Drizzle type generation**: After migration in Batch 1, all coders in Batch 2+ will have correct types. Ensure `drizzle-kit generate` + `push` completes before starting Batch 2.

---

## Done Criteria

- [ ] All 5 database tables exist and have correct schema (verify with `drizzle-kit push`)
- [ ] `public/uploads/menu/` directory exists
- [ ] Admin can create, edit, delete menu categories at `/admin/menu`
- [ ] Admin can create, edit, delete menu items with image upload at `/admin/menu`
- [ ] Admin can create, edit, delete restaurant tables at `/admin/tables`
- [ ] Admin can view and copy customer order URLs for each table
- [ ] Customer can view menu grouped by category at `/order/:tableCode`
- [ ] Customer can add items to cart, adjust quantities, add notes
- [ ] Customer can submit order (creates order + order_items in DB)
- [ ] Admin can view all orders with items at `/admin/orders`
- [ ] Admin can update order status through valid transitions
- [ ] Order dashboard auto-refreshes every 5 seconds
- [ ] Admin can filter orders by status
- [ ] All admin routes are protected by auth guard (redirect to `/` if not logged in)
- [ ] Admin layout has sidebar navigation between admin pages
- [ ] All tests pass
- [ ] No TypeScript diagnostics errors
