"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { StatCard, Card, CardHeader, Table, TR, TD, Spinner } from "../UI";
import { AlertTriangle, PackageX } from "lucide-react";
import Link from "next/link";

type Product = {
  id: string;
  code: string;
  name: string;
  unit: string;
  current_stock: number;
  min_stock: number;
  max_stock: number;
};

export default function LowStockView() {
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const db = createClient();

    // Fetch products where current_stock <= min_stock AND min_stock > 0
    const { data, error } = await db
      .from("erp_products")
      .select("id, code, name, unit, current_stock, min_stock, max_stock")
      .gt("min_stock", 0)
      .order("current_stock", { ascending: true });

    if (!error) {
      // Filter client-side because Supabase doesn't support column-to-column comparisons via the JS client
      const lowStock = ((data as Product[]) ?? []).filter(
        p => p.current_stock <= p.min_stock,
      );
      setProducts(lowStock);
    }
    setLoading(false);
  }

  const outOfStockCount = products.filter(p => p.current_stock === 0).length;
  const lowOnlyCount = products.filter(p => p.current_stock > 0).length;

  if (loading) return <Spinner />;

  return (
    <div className="space-y-6 p-6">
      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard
          label="Low Stock Items"
          value={lowOnlyCount}
          icon={AlertTriangle}
          color="bg-amber-50 text-amber-600"
          sub="At or below minimum stock level"
        />
        <StatCard
          label="Out of Stock"
          value={outOfStockCount}
          icon={PackageX}
          color="bg-red-50 text-red-600"
          sub="Zero units remaining"
        />
      </div>

      <Card>
        <CardHeader
          title="Low Stock Products"
          sub={`${products.length} item${products.length !== 1 ? "s" : ""} need restocking`}
          actions={
            <Link
              href="/admin/inventory/stock-in"
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-900 transition-colors hover:bg-amber-500"
            >
              Record Stock In
            </Link>
          }
        />

        <Table
          headers={["Code", "Name", "Unit", "Current Stock", "Min Stock", "Max Stock", "Shortage"]}
          empty={products.length === 0}
        >
          {products.map(p => {
            const isOut = p.current_stock === 0;
            const shortage = p.min_stock - p.current_stock;
            return (
              <TR key={p.id}>
                <TD>
                  <span className="font-mono text-xs text-slate-500">{p.code}</span>
                </TD>
                <TD>
                  <span className="font-semibold text-slate-800 dark:text-white">{p.name}</span>
                </TD>
                <TD>{p.unit}</TD>
                <TD>
                  <span className={`font-bold ${isOut ? "text-red-600" : "text-amber-600"}`}>
                    {p.current_stock}
                    {isOut && (
                      <span className="ml-1.5 inline-block rounded-full bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-700">
                        OUT
                      </span>
                    )}
                  </span>
                </TD>
                <TD>{p.min_stock}</TD>
                <TD>{p.max_stock > 0 ? p.max_stock : <span className="text-slate-400">—</span>}</TD>
                <TD>
                  <span className="font-semibold text-red-600">−{shortage}</span>
                </TD>
              </TR>
            );
          })}
        </Table>

        {products.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-slate-400">
            <AlertTriangle size={40} strokeWidth={1} className="mb-3 text-green-400" />
            <p className="text-sm font-semibold text-green-600">All products are adequately stocked.</p>
          </div>
        )}
      </Card>
    </div>
  );
}
