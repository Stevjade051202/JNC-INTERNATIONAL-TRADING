export type Product = {
  id: string; name: string; slug: string; category: string; description: string | null;
  image_url: string | null; sku: string | null; unit: string; stock_quantity: number;
  is_active: boolean; created_at: string;
};
export type Inquiry = {
  id: string; customer_name: string; company_name: string | null; email: string;
  phone: string | null; delivery_location?: string | null; items?: { product_id: string | null; product_name: string; category: string; quantity: number; unit: string }[]; message: string | null; status: string; created_at: string;
};
