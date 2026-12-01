"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { fmtDateTime } from "@/lib/utils";
import {
  Table, TR, TD, Spinner, PageWrap, Card, CardHeader,
  SearchInput, Badge,
} from "../UI";

type Transaction = {
  id: string;
  reference: string | null;
  product_name: string;
  type: string;
  quantity: number;
  previous_stock: number;
  new_stock: number;
  reason: string | null;
  created_by: string | null;
  created_at: string;
};

type TypeFilter = "all" | "stock_in" | "stock_out" | "adjustment" | "transfer";

export default function InventoryHistoryView() {
  const [loading, setLoading] = useState(true);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const db = createClient();
    const { data, error } = await db
      .from("inventory_transactions")
      .select(
        "id, reference, product_name, type, quantity, previous_stock, new_stock, reason, created_by, created_at",
      )
      .order("created_at", { ascending: false });

    if (!error) setTransactions((data as Transaction[]) ?? []);
    setLoading(false);
  }

  const filtered = transactions.filter(t => {
    const matchesSearch =
      t.product_name.toLowerCase().includes(search.toLowerCase()) ||
      (t.reference ?? "").toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter === "all" || t.type === typeFilter;
    return matchesSearch && matchesType;
  });

  const typeOptions: { value: TypeFilter; label: string }[] = [
    { value: "all", label: "All Types" },
    { value: "stock_in", label: "Stock In" },
    { value: "stock_out", label: "Stock Out" },
    { value: "adjustment", label: "Adjustment" },
    { value: "transfer", label: "Transfer" },
  ];

  if (loading) return <Spinner />;

  return (
    <PageWrap>
      <Card>
        <CardHeader
          title="Inventory History"
          sub={`${filtered.length} transaction${filtered.length !== 1 ? "s" : ""}`}
        />

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-6 py-3 dark:border-slate-700">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search product or reference…"
          />
          <div className="flex gap-1">
            {typeOptions.map(opt => (
              <button
                key={opt.value}
                onClick={() => setTypeFilter(opt.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  typeFilter === opt.value
                    ? "bg-amber-400 text-slate-900"
                    : "bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <Table
          headers={[
            "Reference",
            "Product",
            "Type",
            "Quantity",
            "Stock Change",
            "Reason",
            "Created By",
            "Date",
          ]}
          empty={filtered.length === 0}
        >
          {filtered.map(t => {
            const isPositive = t.quantity > 0;
            const isNeutral = t.quantity === 0;
            const qtyClass = isNeutral
              ? "text-slate-500"
              : isPositive
              ? "font-bold text-green-600"
              : "font-bold text-red-600";
            return (
              <TR key={t.id}>
                <TD>
                  <span className="font-mono text-xs text-slate-500">{t.reference ?? "—"}</span>
                </TD>
                <TD>
                  <span className="font-semibold">{t.product_name}</span>
                </TD>
                <TD>
                  <Badge status={t.type} />
                </TD>
                <TD>
                  <span className={qtyClass}>
                    {isPositive && t.type !== "adjustment" ? "+" : ""}
                    {t.quantity}
                  </span>
                </TD>
                <TD>
                  <span className="text-slate-500">{t.previous_stock}</span>
                  <span className="mx-1.5 text-slate-300">→</span>
                  <span className="font-semibold text-slate-800 dark:text-white">{t.new_stock}</span>
                </TD>
                <TD>{t.reason ?? <span className="text-slate-400">—</span>}</TD>
                <TD>{t.created_by ?? <span className="text-slate-400">—</span>}</TD>
                <TD className="text-xs text-slate-400">{fmtDateTime(t.created_at)}</TD>
              </TR>
            );
          })}
        </Table>
      </Card>
    </PageWrap>
  );
}
