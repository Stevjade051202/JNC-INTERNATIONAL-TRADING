"use client";
import { STATUS_COLORS, statusLabel } from "@/lib/utils";
import { X, AlertTriangle, CheckCircle2, Info, Loader2 } from "lucide-react";

// ── Status Badge ──────────────────────────────────────────
export function Badge({ status }: { status: string }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${STATUS_COLORS[status] ?? "bg-slate-100 text-slate-600"}`}>
      {statusLabel(status)}
    </span>
  );
}

// ── Stat Card ─────────────────────────────────────────────
export function StatCard({ label, value, icon: Icon, color, sub }: {
  label: string; value: string | number; icon: any; color: string; sub?: string;
}) {
  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm dark:bg-slate-800">
      <div className={`inline-grid h-11 w-11 place-items-center rounded-xl ${color}`}>
        <Icon size={22} />
      </div>
      <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 text-3xl font-black text-slate-800 dark:text-white">{value}</p>
      {sub && <p className="mt-1 text-xs text-slate-400">{sub}</p>}
    </div>
  );
}

// ── Modal ─────────────────────────────────────────────────
export function Modal({ open, onClose, title, children, size = "md" }: {
  open: boolean; onClose: () => void; title: string; children: React.ReactNode; size?: "sm" | "md" | "lg" | "xl";
}) {
  if (!open) return null;
  const widths = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-2xl", xl: "max-w-4xl" };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={onClose}>
      <div className={`w-full ${widths[size]} rounded-2xl bg-white shadow-2xl dark:bg-slate-800`} onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-700">
          <h2 className="text-lg font-extrabold text-slate-800 dark:text-white">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700">
            <X size={18} />
          </button>
        </div>
        <div className="max-h-[80vh] overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}

// ── Toast ─────────────────────────────────────────────────
export function Toast({ msg, type, onClose }: { msg: string; type: "success" | "error" | "info"; onClose: () => void }) {
  const styles = {
    success: "bg-green-50 text-green-800 border-green-200",
    error:   "bg-red-50 text-red-800 border-red-200",
    info:    "bg-blue-50 text-blue-800 border-blue-200",
  };
  const icons = { success: CheckCircle2, error: AlertTriangle, info: Info };
  const Icon = icons[type];
  return (
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-xl border px-4 py-3 shadow-lg ${styles[type]}`}>
      <Icon size={16} />
      <span className="text-sm font-semibold">{msg}</span>
      <button onClick={onClose} className="ml-2 opacity-60 hover:opacity-100"><X size={14} /></button>
    </div>
  );
}

// ── Field ─────────────────────────────────────────────────
export function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1 block text-xs font-bold text-slate-500 dark:text-slate-400">
        {label}{required && <span className="ml-0.5 text-red-500">*</span>}
      </label>
      {children}
    </div>
  );
}

export const inp = "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-400 dark:border-slate-600 dark:bg-slate-700 dark:text-white";
export const sel = "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-400 dark:border-slate-600 dark:bg-slate-700 dark:text-white";

// ── Table ─────────────────────────────────────────────────
export function Table({ headers, children, empty }: { headers: string[]; children: React.ReactNode; empty?: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 dark:bg-slate-700/50">
          <tr>
            {headers.map(h => (
              <th key={h} className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-400">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
      {empty && <p className="p-10 text-center text-sm text-slate-400">No records found.</p>}
    </div>
  );
}

export function TR({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) {
  return (
    <tr onClick={onClick} className={`border-t border-slate-50 dark:border-slate-700 ${onClick ? "cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50" : ""}`}>
      {children}
    </tr>
  );
}

export function TD({ children, className = "" }: { children?: React.ReactNode; className?: string }) {
  return <td className={`px-4 py-3 text-slate-700 dark:text-slate-300 ${className}`}>{children}</td>;
}

// ── Confirm Dialog ────────────────────────────────────────
export function Confirm({ open, message, onConfirm, onCancel }: {
  open: boolean; message: string; onConfirm: () => void; onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-800">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-red-50 text-red-500">
            <AlertTriangle size={22} />
          </div>
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{message}</p>
        </div>
        <div className="mt-5 flex justify-end gap-3">
          <button onClick={onCancel} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300">Cancel</button>
          <button onClick={onConfirm} className="rounded-xl bg-red-500 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600">Delete</button>
        </div>
      </div>
    </div>
  );
}

// ── Loading skeleton ──────────────────────────────────────
export function Skeleton() {
  return (
    <div className="space-y-3 p-6">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="h-10 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-700" />
      ))}
    </div>
  );
}

// ── Empty state ───────────────────────────────────────────
export function Empty({ message = "No records found." }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-slate-400">
      <Info size={40} strokeWidth={1} className="mb-3" />
      <p className="text-sm">{message}</p>
    </div>
  );
}

// ── Spinner ───────────────────────────────────────────────
export function Spinner() {
  return (
    <div className="flex items-center justify-center py-20">
      <Loader2 size={30} className="animate-spin text-amber-400" />
    </div>
  );
}

// ── Search input ──────────────────────────────────────────
export function SearchInput({ value, onChange, placeholder = "Search..." }: {
  value: string; onChange: (v: string) => void; placeholder?: string;
}) {
  return (
    <input
      className={inp + " max-w-xs"}
      placeholder={placeholder}
      value={value}
      onChange={e => onChange(e.target.value)}
    />
  );
}

// ── Btn ───────────────────────────────────────────────────
export function Btn({ children, onClick, variant = "primary", size = "md", type = "button", disabled }: {
  children: React.ReactNode; onClick?: () => void; variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md"; type?: "button" | "submit"; disabled?: boolean;
}) {
  const v = {
    primary:   "bg-amber-400 text-slate-900 hover:bg-amber-500",
    secondary: "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 dark:bg-slate-700 dark:border-slate-600 dark:text-white",
    danger:    "bg-red-500 text-white hover:bg-red-600",
    ghost:     "text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700",
  }[variant];
  const s = size === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-2.5 text-sm";
  return (
    <button type={type} onClick={onClick} disabled={disabled}
      className={`inline-flex items-center gap-2 rounded-xl font-semibold transition-colors disabled:opacity-50 ${v} ${s}`}>
      {children}
    </button>
  );
}

// ── Page wrapper ──────────────────────────────────────────
export function PageWrap({ children }: { children: React.ReactNode }) {
  return <div className="space-y-5 p-6">{children}</div>;
}

// ── Card ──────────────────────────────────────────────────
export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl bg-white shadow-sm dark:bg-slate-800 ${className}`}>{children}</div>;
}

export function CardHeader({ title, sub, actions }: { title: string; sub?: string; actions?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-700">
      <div>
        <h2 className="font-extrabold text-slate-800 dark:text-white">{title}</h2>
        {sub && <p className="text-xs text-slate-400">{sub}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
