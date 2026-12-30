-- Every visitor gets a workspace. Rows of the 'base' workspace are the starting data that all
-- visitors share. Changing one copies it into the visitor's workspace, and the copy hides the
-- original. See server/src/db/views.ts.
-- Money is in cents, and times are milliseconds since the epoch.

CREATE TABLE workspaces (
  id TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX workspaces_expiry ON workspaces (expires_at);

CREATE TABLE customers (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL UNIQUE REFERENCES workspaces (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

-- Only a hash of the cookie is stored, so the table cannot be used to sign in.
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces (id) ON DELETE CASCADE,
  customer_id TEXT REFERENCES customers (id) ON DELETE CASCADE,
  staff_username TEXT,
  staff_until INTEGER,
  expires_at INTEGER NOT NULL
);
CREATE INDEX sessions_workspace ON sessions (workspace_id);
CREATE INDEX sessions_expiry ON sessions (expires_at);

CREATE TABLE products (
  workspace_id TEXT NOT NULL REFERENCES workspaces (id) ON DELETE CASCADE,
  id INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  brand TEXT,
  price INTEGER NOT NULL CHECK (price >= 0),
  discount REAL NOT NULL DEFAULT 0 CHECK (discount >= 0 AND discount < 100),
  rating REAL NOT NULL DEFAULT 0,
  review_count INTEGER NOT NULL DEFAULT 0,
  stock INTEGER NOT NULL CHECK (stock >= 0),
  sku TEXT NOT NULL,
  weight REAL NOT NULL DEFAULT 0,
  width REAL NOT NULL DEFAULT 0,
  height REAL NOT NULL DEFAULT 0,
  depth REAL NOT NULL DEFAULT 0,
  warranty TEXT NOT NULL,
  shipping TEXT NOT NULL,
  returns TEXT NOT NULL,
  min_order INTEGER NOT NULL DEFAULT 1,
  barcode TEXT NOT NULL DEFAULT '',
  qr_code TEXT NOT NULL DEFAULT '',
  tags TEXT NOT NULL DEFAULT '[]',
  images TEXT NOT NULL DEFAULT '[]',
  thumbnail TEXT NOT NULL,
  deleted INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (workspace_id, id)
) WITHOUT ROWID;

CREATE TABLE reviews (
  id INTEGER PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces (id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  author TEXT NOT NULL,
  email TEXT NOT NULL,
  verified INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX reviews_product ON reviews (workspace_id, product_id);
CREATE UNIQUE INDEX reviews_one_each ON reviews (workspace_id, product_id)
  WHERE workspace_id <> 'base';

CREATE TABLE images (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces (id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  data BLOB NOT NULL
);
CREATE INDEX images_workspace ON images (workspace_id);

CREATE TABLE cart_items (
  workspace_id TEXT NOT NULL REFERENCES workspaces (id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  added_at INTEGER NOT NULL,
  PRIMARY KEY (workspace_id, product_id)
) WITHOUT ROWID;

CREATE TABLE wishlist_items (
  workspace_id TEXT NOT NULL REFERENCES workspaces (id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL,
  added_at INTEGER NOT NULL,
  PRIMARY KEY (workspace_id, product_id)
) WITHOUT ROWID;

CREATE TABLE addresses (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces (id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX addresses_workspace ON addresses (workspace_id);

CREATE TABLE coupons (
  workspace_id TEXT NOT NULL REFERENCES workspaces (id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('percent', 'fixed', 'shipping')),
  -- Percent for 'percent', cents for 'fixed', and unused for 'shipping'.
  value INTEGER NOT NULL DEFAULT 0,
  min_total INTEGER NOT NULL DEFAULT 0,
  max_uses INTEGER,
  expires_at INTEGER,
  active INTEGER NOT NULL DEFAULT 1,
  deleted INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (workspace_id, code)
) WITHOUT ROWID;

CREATE TABLE orders (
  workspace_id TEXT NOT NULL REFERENCES workspaces (id) ON DELETE CASCADE,
  id TEXT NOT NULL,
  -- Chosen by the browser, so sending the same order twice creates it once.
  request_id TEXT,
  sample INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('pending', 'shipped', 'delivered', 'cancelled')),
  placed_at INTEGER NOT NULL,
  shipped_at INTEGER,
  delivered_at INTEGER,
  cancelled_at INTEGER,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  shipping_method TEXT NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('cash', 'card')),
  payment_status TEXT NOT NULL CHECK (payment_status IN ('unpaid', 'paid', 'refunded')),
  coupon_code TEXT,
  -- Before any discount.
  subtotal INTEGER NOT NULL,
  -- After product discounts.
  items_total INTEGER NOT NULL,
  coupon_discount INTEGER NOT NULL DEFAULT 0,
  shipping_fee INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL,
  PRIMARY KEY (workspace_id, id),
  UNIQUE (workspace_id, request_id)
) WITHOUT ROWID;

-- Copied from the product at purchase, so later changes do not alter past orders.
CREATE TABLE order_items (
  workspace_id TEXT NOT NULL,
  order_id TEXT NOT NULL,
  product_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  thumbnail TEXT NOT NULL,
  category TEXT NOT NULL,
  price INTEGER NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  PRIMARY KEY (workspace_id, order_id, product_id),
  FOREIGN KEY (workspace_id, order_id) REFERENCES orders (workspace_id, id) ON DELETE CASCADE
) WITHOUT ROWID;

-- One US dollar in each currency.
CREATE TABLE exchange_rates (
  currency TEXT PRIMARY KEY,
  rate REAL NOT NULL,
  updated_at INTEGER NOT NULL
);

-- Never expires.
INSERT INTO workspaces (id, created_at, expires_at) VALUES ('base', 0, 9007199254740991);

INSERT INTO coupons (workspace_id, code, kind, value, min_total, max_uses, expires_at, created_at)
VALUES
  ('base', 'WELCOME10', 'percent', 10, 0, NULL, NULL, 1767225600000),
  ('base', 'SAVE20', 'fixed', 2000, 10000, NULL, NULL, 1767225601000),
  ('base', 'FREESHIP', 'shipping', 0, 2500, NULL, NULL, 1767225602000);

-- Starting values, refreshed every day.
INSERT INTO exchange_rates (currency, rate, updated_at) VALUES
  ('EGP', 53.819963, 1798588952000),
  ('SAR', 3.75, 1798588952000),
  ('AED', 3.6725, 1798588952000),
  ('EUR', 0.938888, 1798588952000);
