// ── Existing ──────────────────────────────────────────────
export type Product = {
  id: string; name: string; slug: string; category: string; description: string | null;
  image_url: string | null; sku: string | null; unit: string; stock_quantity: number;
  is_active: boolean; created_at: string;
};
export type Inquiry = {
  id: string; customer_name: string; company_name: string | null; email: string;
  phone: string | null; delivery_location?: string | null;
  items?: { product_id: string | null; product_name: string; category: string; quantity: number; unit: string }[];
  message: string | null; status: string; created_at: string;
};

// ── ERP Types ─────────────────────────────────────────────

export type Category = {
  id: string; name: string; description: string | null; image_url: string | null; created_at: string;
};

export type Brand = {
  id: string; name: string; description: string | null; logo_url: string | null; created_at: string;
};

export type ERPProduct = {
  id: string;
  code: string;
  name: string;
  category_id: string | null;
  brand_id: string | null;
  description: string | null;
  image_url: string | null;
  unit: string;
  purchase_cost: number;
  selling_price: number;
  current_stock: number;
  min_stock: number;
  max_stock: number;
  barcode: string | null;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
  category?: Category;
  brand?: Brand;
};

export type Customer = {
  id: string;
  name: string;
  company: string | null;
  email: string;
  phone: string | null;
  address: string | null;
  city: string | null;
  notes: string | null;
  created_at: string;
};

export type Supplier = {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  notes: string | null;
  created_at: string;
};

export type Order = {
  id: string;
  order_number: string;
  customer_id: string | null;
  customer_name: string;
  customer_email: string;
  status: "pending" | "reviewing" | "approved" | "processing" | "ready" | "shipped" | "delivered" | "cancelled";
  total_amount: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
  customer?: Customer;
};

export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
};

export type Quotation = {
  id: string;
  quote_number: string;
  customer_id: string | null;
  customer_name: string;
  customer_email: string;
  status: "draft" | "sent" | "accepted" | "rejected" | "expired";
  subtotal: number;
  discount: number;
  total_amount: number;
  valid_until: string | null;
  terms: string | null;
  notes: string | null;
  created_at: string;
  items?: QuotationItem[];
};

export type QuotationItem = {
  id: string;
  quotation_id: string;
  product_id: string | null;
  product_name: string;
  quantity: number;
  unit_price: number;
  discount: number;
  total_price: number;
};

export type PurchaseOrder = {
  id: string;
  po_number: string;
  supplier_id: string | null;
  supplier_name: string;
  status: "draft" | "pending" | "approved" | "ordered" | "partial" | "received" | "cancelled";
  total_amount: number;
  notes: string | null;
  created_at: string;
  items?: PurchaseOrderItem[];
  supplier?: Supplier;
};

export type PurchaseOrderItem = {
  id: string;
  po_id: string;
  product_id: string | null;
  product_name: string;
  quantity: number;
  received_qty: number;
  unit_cost: number;
  total_cost: number;
};

export type Invoice = {
  id: string;
  invoice_number: string;
  order_id: string | null;
  customer_id: string | null;
  customer_name: string;
  customer_email: string;
  status: "draft" | "sent" | "paid" | "partial" | "overdue" | "cancelled";
  subtotal: number;
  tax: number;
  discount: number;
  total_amount: number;
  amount_paid: number;
  due_date: string | null;
  notes: string | null;
  created_at: string;
  items?: InvoiceItem[];
};

export type InvoiceItem = {
  id: string;
  invoice_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
};

export type Payment = {
  id: string;
  invoice_id: string;
  reference: string;
  amount: number;
  method: "cash" | "bank_transfer" | "check" | "online" | "other";
  date: string;
  notes: string | null;
  created_at: string;
};

export type Delivery = {
  id: string;
  order_id: string | null;
  reference: string;
  tracking_number: string | null;
  customer_name: string;
  address: string;
  status: "pending" | "assigned" | "in_transit" | "delivered" | "failed";
  assigned_to: string | null;
  scheduled_date: string | null;
  delivered_date: string | null;
  notes: string | null;
  created_at: string;
};

export type InventoryTransaction = {
  id: string;
  product_id: string;
  product_name: string;
  type: "stock_in" | "stock_out" | "adjustment" | "transfer";
  quantity: number;
  previous_stock: number;
  new_stock: number;
  reference: string | null;
  reason: string | null;
  created_by: string | null;
  created_at: string;
};

export type Employee = {
  id: string;
  user_id: string | null;
  name: string;
  email: string;
  role: "super_admin" | "admin" | "sales" | "warehouse" | "accounting";
  phone: string | null;
  is_active: boolean;
  created_at: string;
};

export type ActivityLog = {
  id: string;
  user_id: string | null;
  user_name: string;
  action: string;
  entity: string | null;
  entity_id: string | null;
  details: string | null;
  created_at: string;
};

export type CompanySettings = {
  id: string;
  name: string;
  logo_url: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  tax_id: string | null;
  currency: string;
  invoice_prefix: string;
  quote_prefix: string;
  po_prefix: string;
  payment_terms: string | null;
  updated_at: string;
};

export type Notification = {
  id: string;
  title: string;
  message: string;
  type: "order" | "inventory" | "payment" | "delivery" | "system";
  is_read: boolean;
  link: string | null;
  created_at: string;
};
