export function fmt(amount: number, currency = "PHP") {
  return new Intl.NumberFormat("en-PH", { style: "currency", currency, minimumFractionDigits: 2 }).format(amount);
}

export function fmtDate(date: string | null | undefined) {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" });
}

export function fmtDateTime(date: string | null | undefined) {
  if (!date) return "—";
  return new Date(date).toLocaleString("en-PH", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function genRef(prefix: string) {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const r = Math.floor(Math.random() * 9000 + 1000);
  return `${prefix}-${y}${m}${d}-${r}`;
}

export const STATUS_COLORS: Record<string, string> = {
  // Orders
  pending:    "bg-blue-100 text-blue-800",
  reviewing:  "bg-yellow-100 text-yellow-800",
  approved:   "bg-green-100 text-green-800",
  processing: "bg-orange-100 text-orange-800",
  ready:      "bg-teal-100 text-teal-800",
  shipped:    "bg-purple-100 text-purple-800",
  delivered:  "bg-green-100 text-green-800",
  cancelled:  "bg-red-100 text-red-800",
  // Quotes / PO / Invoice
  draft:      "bg-slate-100 text-slate-700",
  sent:       "bg-blue-100 text-blue-800",
  accepted:   "bg-green-100 text-green-800",
  rejected:   "bg-red-100 text-red-700",
  expired:    "bg-slate-100 text-slate-500",
  ordered:    "bg-indigo-100 text-indigo-800",
  partial:    "bg-orange-100 text-orange-800",
  received:   "bg-green-100 text-green-800",
  paid:       "bg-green-100 text-green-800",
  overdue:    "bg-red-100 text-red-800",
  // Delivery
  assigned:   "bg-blue-100 text-blue-800",
  in_transit: "bg-purple-100 text-purple-800",
  failed:     "bg-red-100 text-red-800",
  // Active
  active:     "bg-green-100 text-green-800",
  inactive:   "bg-slate-100 text-slate-500",
  new:        "bg-blue-100 text-blue-800",
};

export function statusLabel(s: string) {
  const map: Record<string, string> = {
    pending: "Pending", reviewing: "Reviewing", approved: "Approved",
    processing: "Processing", ready: "Ready", shipped: "Shipped",
    delivered: "Delivered", cancelled: "Cancelled", draft: "Draft",
    sent: "Sent", accepted: "Accepted", rejected: "Rejected", expired: "Expired",
    ordered: "Ordered", partial: "Partial", received: "Received",
    paid: "Paid", overdue: "Overdue", active: "Active", inactive: "Inactive",
    assigned: "Assigned", in_transit: "In Transit", failed: "Failed",
    new: "New", quoted: "Quoted", confirmed: "Confirmed", completed: "Completed",
    stock_in: "Stock In", stock_out: "Stock Out", adjustment: "Adjustment", transfer: "Transfer",
    cash: "Cash", bank_transfer: "Bank Transfer", check: "Check", online: "Online", other: "Other",
    super_admin: "Super Admin", admin: "Admin", sales: "Sales", warehouse: "Warehouse", accounting: "Accounting",
  };
  return map[s] ?? s;
}
