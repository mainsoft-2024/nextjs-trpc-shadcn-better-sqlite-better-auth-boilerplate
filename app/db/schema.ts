import { relations, sql } from 'drizzle-orm';
import { index, sqliteTable } from 'drizzle-orm/sqlite-core';

export const todos = sqliteTable('todo', (d) => ({
  id: d.integer({ mode: 'number' }).primaryKey({ autoIncrement: true }),
  text: d.text({ length: 256 }).notNull(),
  completed: d.integer({ mode: 'number' }).default(0).notNull(),
  createdAt: d
    .integer({ mode: 'number' })
    .default(sql`(unixepoch())`)
    .notNull(),
}));

export const user = sqliteTable('user', (d) => ({
  id: d
    .text({ length: 255 })
    .notNull()
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: d.text({ length: 255 }),
  email: d.text({ length: 255 }).notNull().unique(),
  emailVerified: d.integer({ mode: 'boolean' }).default(false),
  image: d.text({ length: 255 }),
  createdAt: d
    .integer({ mode: 'timestamp' })
    .default(sql`(unixepoch())`)
    .notNull(),
  updatedAt: d.integer({ mode: 'timestamp' }).$onUpdate(() => new Date()),
}));

export const userRelations = relations(user, ({ many }) => ({
  account: many(account),
  session: many(session),
}));

export const account = sqliteTable(
  'account',
  (d) => ({
    id: d
      .text({ length: 255 })
      .notNull()
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: d
      .text({ length: 255 })
      .notNull()
      .references(() => user.id),
    accountId: d.text({ length: 255 }).notNull(),
    providerId: d.text({ length: 255 }).notNull(),
    accessToken: d.text(),
    refreshToken: d.text(),
    accessTokenExpiresAt: d.integer({ mode: 'timestamp' }),
    refreshTokenExpiresAt: d.integer({ mode: 'timestamp' }),
    scope: d.text({ length: 255 }),
    idToken: d.text(),
    password: d.text(),
    createdAt: d
      .integer({ mode: 'timestamp' })
      .default(sql`(unixepoch())`)
      .notNull(),
    updatedAt: d.integer({ mode: 'timestamp' }).$onUpdate(() => new Date()),
  }),
  (t) => [index('account_user_id_idx').on(t.userId)],
);

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, { fields: [account.userId], references: [user.id] }),
}));

export const session = sqliteTable(
  'session',
  (d) => ({
    id: d
      .text({ length: 255 })
      .notNull()
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: d
      .text({ length: 255 })
      .notNull()
      .references(() => user.id),
    token: d.text({ length: 255 }).notNull().unique(),
    expiresAt: d.integer({ mode: 'timestamp' }).notNull(),
    ipAddress: d.text({ length: 255 }),
    userAgent: d.text({ length: 255 }),
    createdAt: d
      .integer({ mode: 'timestamp' })
      .default(sql`(unixepoch())`)
      .notNull(),
    updatedAt: d.integer({ mode: 'timestamp' }).$onUpdate(() => new Date()),
  }),
  (t) => [index('session_user_id_idx').on(t.userId)],
);

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, { fields: [session.userId], references: [user.id] }),
}));

export const verification = sqliteTable(
  'verification',
  (d) => ({
    id: d
      .text({ length: 255 })
      .notNull()
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    identifier: d.text({ length: 255 }).notNull(),
    value: d.text({ length: 255 }).notNull(),
    expiresAt: d.integer({ mode: 'timestamp' }).notNull(),
    createdAt: d
      .integer({ mode: 'timestamp' })
      .default(sql`(unixepoch())`)
      .notNull(),
    updatedAt: d.integer({ mode: 'timestamp' }).$onUpdate(() => new Date()),
  }),
  (t) => [index('verification_identifier_idx').on(t.identifier)],
);

export const menuCategories = sqliteTable('menu_category', (d) => ({
  id: d.integer({ mode: 'number' }).primaryKey({ autoIncrement: true }),
  name: d.text({ length: 100 }).notNull(),
  sortOrder: d.integer({ mode: 'number' }).default(0).notNull(),
  createdAt: d.integer({ mode: 'number' }).default(sql`(unixepoch())`).notNull(),
}));

export const menuItems = sqliteTable('menu_item', (d) => ({
  id: d.integer({ mode: 'number' }).primaryKey({ autoIncrement: true }),
  categoryId: d.integer({ mode: 'number' }).notNull().references(() => menuCategories.id),
  name: d.text({ length: 200 }).notNull(),
  description: d.text({ length: 500 }),
  price: d.integer({ mode: 'number' }).notNull(),
  imagePath: d.text({ length: 500 }),
  isAvailable: d.integer({ mode: 'boolean' }).default(true).notNull(),
  sortOrder: d.integer({ mode: 'number' }).default(0).notNull(),
  createdAt: d.integer({ mode: 'number' }).default(sql`(unixepoch())`).notNull(),
}));

export const tables = sqliteTable('table', (d) => ({
  id: d.integer({ mode: 'number' }).primaryKey({ autoIncrement: true }),
  name: d.text({ length: 100 }).notNull(),
  accessCode: d.text({ length: 20 }).notNull().unique(),
  createdAt: d.integer({ mode: 'number' }).default(sql`(unixepoch())`).notNull(),
}));

export const orders = sqliteTable('order', (d) => ({
  id: d.integer({ mode: 'number' }).primaryKey({ autoIncrement: true }),
  tableId: d.integer({ mode: 'number' }).notNull().references(() => tables.id),
  status: d.text({ length: 20 }).notNull().default('pending'),
  totalAmount: d.integer({ mode: 'number' }).notNull().default(0),
  createdAt: d.integer({ mode: 'number' }).default(sql`(unixepoch())`).notNull(),
}));

export const orderItems = sqliteTable('order_item', (d) => ({
  id: d.integer({ mode: 'number' }).primaryKey({ autoIncrement: true }),
  orderId: d.integer({ mode: 'number' }).notNull().references(() => orders.id),
  menuItemId: d.integer({ mode: 'number' }).notNull().references(() => menuItems.id),
  quantity: d.integer({ mode: 'number' }).notNull().default(1),
  unitPrice: d.integer({ mode: 'number' }).notNull(),
  note: d.text({ length: 500 }),
}));
