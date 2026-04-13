## 1. Database Schema

- [x] 1.1 Add menu_categories, menu_items, tables, orders, order_items tables to app/db/schema.ts
- [x] 1.2 Create Drizzle migration and run it
- [x] 1.3 Create public/uploads/menu/ directory for image storage

## 2. Admin Menu Management

- [x] 2.1 Create admin menu management route at /admin/menu with loader (list categories + items) and actions (CRUD)
- [x] 2.2 Build menu category CRUD UI (add/edit/delete categories)
- [x] 2.3 Build menu item CRUD UI with image upload (name, price, description, category, image, availability toggle)
- [x] 2.4 Implement server-side image upload handling (save to public/uploads/menu/)

## 3. Admin Table Management

- [x] 3.1 Create admin table management route at /admin/tables with loader and actions
- [x] 3.2 Build table CRUD UI with auto-generated access codes
- [x] 3.3 Display order URL per table with copy-to-clipboard

## 4. Customer Menu & Ordering

- [x] 4.1 Create customer menu route at /order/:tableCode with loader (validate table, load menu)
- [x] 4.2 Build mobile-first menu display UI (items grouped by category with images, prices)
- [x] 4.3 Implement client-side cart state (add items, adjust quantity, notes)
- [x] 4.4 Build cart review and order submission UI
- [x] 4.5 Implement order submission action (create order + order_items in DB)

## 5. Order Dashboard

- [x] 5.1 Create admin order dashboard route at /admin/orders with loader (list orders with items + table info)
- [x] 5.2 Build order dashboard UI with status cards/columns
- [x] 5.3 Implement order status update actions (pending→preparing→ready→completed, cancel)
- [x] 5.4 Add 5-second polling for real-time order updates
- [x] 5.5 Add status filter (all/pending/preparing/ready/completed/cancelled)

## 6. Navigation & Integration

- [x] 6.1 Add admin routes to app/routes.ts
- [x] 6.2 Add admin navigation sidebar/header with links to menu, tables, orders
- [x] 6.3 Verify admin routes require authentication (existing better-auth)