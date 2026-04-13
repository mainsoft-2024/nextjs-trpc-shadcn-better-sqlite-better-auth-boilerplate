import { type RouteConfig, index, route, layout } from '@react-router/dev/routes';

export default [
  index('routes/_index.tsx'),
  route('api/auth/*', 'routes/api.auth.$.ts'),

  // Admin routes (auth guarded via layout loader)
  layout('routes/admin.layout.tsx', [
    route('admin/menu', 'routes/admin.menu.tsx'),
    route('admin/tables', 'routes/admin.tables.tsx'),
    route('admin/orders', 'routes/admin.orders.tsx'),
  ]),

  // Customer-facing order route (no auth)
  route('order/:tableCode', 'routes/order.$tableCode.tsx'),
] satisfies RouteConfig;
