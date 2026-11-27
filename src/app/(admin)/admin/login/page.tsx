import AdminLogin from "@/components/AdminLogin";

export default function Login() {
  return (
    <div className="grid min-h-screen place-items-center bg-slate-900 p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <p className="text-xs font-extrabold tracking-[.3em] text-amber-400">JNC INTERNATIONAL TRADING</p>
          <h1 className="mt-3 text-3xl font-black text-white">Admin sign in</h1>
          <p className="mt-2 text-sm text-slate-400">Authorized administrators only.</p>
        </div>
        <div className="rounded-2xl bg-white p-8 shadow-2xl">
          <AdminLogin />
        </div>
      </div>
    </div>
  );
}
