"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { fmtDateTime } from "@/lib/utils";
import { Table, TR, TD, Spinner, SearchInput, PageWrap, Card, CardHeader } from "../UI";

type Log = {
  id: string;
  user_name: string;
  action: string;
  entity: string | null;
  details: string | null;
  created_at: string;
};

export default function ActivityLogsView() {
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<Log[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const db = createClient();

    const [{ count }, { data }] = await Promise.all([
      db.from("activity_logs").select("*", { count: "exact", head: true }),
      db
        .from("activity_logs")
        .select("id, user_name, action, entity, details, created_at")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    setTotal(count ?? 0);
    setLogs((data as Log[]) ?? []);
    setLoading(false);
  }

  const filtered = logs.filter(l => {
    const q = search.toLowerCase();
    return (
      l.user_name.toLowerCase().includes(q) ||
      l.action.toLowerCase().includes(q)
    );
  });

  if (loading) return <Spinner />;

  return (
    <PageWrap>
      <Card>
        <CardHeader
          title="Activity Logs"
          sub={`${total} total log entries — showing last 50`}
        />

        <div className="border-b border-slate-100 px-6 py-3 dark:border-slate-700">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by user or action…"
          />
        </div>

        <Table
          headers={["User", "Action", "Entity", "Details", "Date & Time"]}
          empty={filtered.length === 0}
        >
          {filtered.map(l => (
            <TR key={l.id}>
              <TD>
                <span className="font-semibold text-slate-800 dark:text-white">
                  {l.user_name}
                </span>
              </TD>
              <TD>{l.action}</TD>
              <TD>
                {l.entity ? (
                  <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                    {l.entity}
                  </span>
                ) : (
                  <span className="text-slate-400">—</span>
                )}
              </TD>
              <TD>
                {l.details ? (
                  <span className="max-w-xs truncate block text-slate-500 dark:text-slate-400">
                    {l.details}
                  </span>
                ) : (
                  <span className="text-slate-400">—</span>
                )}
              </TD>
              <TD className="whitespace-nowrap text-xs text-slate-400">
                {fmtDateTime(l.created_at)}
              </TD>
            </TR>
          ))}
        </Table>
      </Card>
    </PageWrap>
  );
}
