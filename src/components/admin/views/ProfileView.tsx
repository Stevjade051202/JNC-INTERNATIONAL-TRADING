"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Toast, Field, inp, Btn, PageWrap, Card, CardHeader } from "../UI";
import { User, KeyRound } from "lucide-react";

type ToastState = { msg: string; type: "success" | "error" | "info" } | null;

export default function ProfileView() {
  const [userEmail, setUserEmail] = useState("");
  const [userId, setUserId] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);

  useEffect(() => { loadUser(); }, []);

  async function loadUser() {
    const db = createClient();
    const { data } = await db.auth.getUser();
    if (data?.user) {
      setUserEmail(data.user.email ?? "");
      setUserId(data.user.id);
    }
  }

  async function handlePasswordUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!newPassword) {
      showToast("Please enter a new password.", "error");
      return;
    }
    if (newPassword.length < 6) {
      showToast("Password must be at least 6 characters.", "error");
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast("Passwords do not match.", "error");
      return;
    }

    setSaving(true);
    const db = createClient();
    const { error } = await db.auth.updateUser({ password: newPassword });

    if (error) {
      showToast(error.message || "Failed to update password.", "error");
    } else {
      showToast("Password updated successfully.", "success");
      setNewPassword("");
      setConfirmPassword("");
    }
    setSaving(false);
  }

  function showToast(msg: string, type: "success" | "error" | "info") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }

  return (
    <PageWrap>
      {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}

      {/* User Info */}
      <Card>
        <CardHeader title="Profile" sub="Your account information" />
        <div className="p-6">
          <div className="flex items-start gap-4">
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-amber-100 text-amber-600">
              <User size={28} />
            </div>
            <div className="space-y-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Email Address</p>
                <p className="text-sm font-semibold text-slate-800 dark:text-white">{userEmail || "—"}</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">User ID</p>
                <p className="font-mono text-xs text-slate-500 break-all">{userId || "—"}</p>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Change Password */}
      <Card>
        <CardHeader
          title="Change Password"
          sub="Update your login password"
        />
        <form onSubmit={handlePasswordUpdate} className="space-y-4 p-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-500 dark:bg-slate-700">
              <KeyRound size={18} />
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Enter a new password below. It must be at least 6 characters.
            </p>
          </div>

          <Field label="New Password" required>
            <input
              className={inp}
              type="password"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              placeholder="New password"
              autoComplete="new-password"
              required
              minLength={6}
            />
          </Field>

          <Field label="Confirm Password" required>
            <input
              className={inp}
              type="password"
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              autoComplete="new-password"
              required
            />
          </Field>

          {newPassword && confirmPassword && newPassword !== confirmPassword && (
            <p className="text-xs font-semibold text-red-500">Passwords do not match.</p>
          )}

          <div className="flex justify-end pt-2">
            <Btn type="submit" disabled={saving}>
              {saving ? "Updating…" : "Update Password"}
            </Btn>
          </div>
        </form>
      </Card>
    </PageWrap>
  );
}
