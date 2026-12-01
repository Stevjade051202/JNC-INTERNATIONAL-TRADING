"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Menu, Bell, LogOut, Sun, Moon } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function TopBar({ onMenuClick, title }: { onMenuClick: () => void; title: string }) {
  const [user, setUser] = useState("");
  const [dark, setDark] = useState(false);
  const router = useRouter();

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => setUser(data.user?.email ?? "Admin"));
    const saved = localStorage.getItem("jnc_dark");
    if (saved === "1") { document.documentElement.classList.add("dark"); setDark(true); }
  }, []);

  function toggleDark() {
    const next = !dark;
    setDark(next);
    localStorage.setItem("jnc_dark", next ? "1" : "0");
    document.documentElement.classList.toggle("dark", next);
  }

  async function signout() {
    await createClient().auth.signOut();
    router.push("/admin/login");
  }

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6 dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-center gap-4">
        <button onClick={onMenuClick} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden">
          <Menu size={20} />
        </button>
        <h1 className="text-lg font-black text-slate-800 dark:text-white">{title}</h1>
      </div>
      <div className="flex items-center gap-2">
        <button onClick={toggleDark} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800">
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <button className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800">
          <Bell size={18} />
        </button>
        <div className="flex items-center gap-3 border-l border-slate-200 pl-3 dark:border-slate-700">
          <div className="grid h-8 w-8 place-items-center rounded-full bg-amber-400 text-xs font-black text-slate-900">
            {user.charAt(0).toUpperCase()}
          </div>
          <span className="hidden text-xs font-semibold text-slate-600 dark:text-slate-400 sm:block">{user}</span>
          <button onClick={signout} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-500 dark:hover:bg-slate-800">
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </header>
  );
}
