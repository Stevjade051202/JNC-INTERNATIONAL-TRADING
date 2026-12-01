"use client";
// Legacy AdminPanel — now replaced by the full ERP admin system at /admin
// This file is kept only to avoid breaking any stale imports.
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function AdminPanel() {
  const router = useRouter();
  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => {
      if (!data.user) router.replace("/admin/login");
      else router.replace("/admin");
    });
  }, []);
  return (
    <div className="grid min-h-screen place-items-center bg-slate-900">
      <p className="text-sm text-slate-400">Loading admin dashboard...</p>
    </div>
  );
}
