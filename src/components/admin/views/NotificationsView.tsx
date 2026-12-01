"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { fmtDateTime } from "@/lib/utils";
import {
  Badge, Modal, Toast, Field, inp, sel, Table, TR, TD,
  Spinner, Empty, Btn, PageWrap, Card, CardHeader,
} from "../UI";
import { Bell, Plus, CheckCheck } from "lucide-react";

type Notification = {
  id: string;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  link: string | null;
  created_at: string;
};

type ToastState = { msg: string; type: "success" | "error" | "info" } | null;

const TYPES = ["order", "inventory", "payment", "delivery", "system"] as const;

export default function NotificationsView() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);

  // Form state
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [type, setType] = useState<string>("system");
  const [link, setLink] = useState("");

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const db = createClient();
    const { data } = await db
      .from("notifications")
      .select("id, title, message, type, is_read, link, created_at")
      .order("created_at", { ascending: false });
    setNotifications((data as Notification[]) ?? []);
    setLoading(false);
  }

  async function markAllRead() {
    const db = createClient();
    const { error } = await db
      .from("notifications")
      .update({ is_read: true })
      .eq("is_read", false);
    if (error) { showToast("Failed to mark all as read.", "error"); return; }
    showToast("All notifications marked as read.", "success");
    load();
  }

  async function markOneRead(id: string) {
    const db = createClient();
    const { error } = await db
      .from("notifications")
      .update({ is_read: true })
      .eq("id", id);
    if (error) { showToast("Failed to update notification.", "error"); return; }
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
  }

  function openModal() {
    setTitle("");
    setMessage("");
    setType("system");
    setLink("");
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    setSaving(true);
    const db = createClient();
    const { error } = await db.from("notifications").insert({
      title: title.trim(),
      message: message.trim(),
      type,
      link: link.trim() || null,
      is_read: false,
    });
    if (error) {
      showToast("Failed to create notification.", "error");
      setSaving(false);
      return;
    }
    showToast("Notification created.", "success");
    setModalOpen(false);
    setSaving(false);
    load();
  }

  function showToast(msg: string, type: "success" | "error" | "info") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }

  const unreadCount = notifications.filter(n => !n.is_read).length;

  if (loading) return <Spinner />;

  return (
    <PageWrap>
      {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}

      <Card>
        <CardHeader
          title="Notifications"
          sub={unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
          actions={
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <Btn variant="secondary" size="sm" onClick={markAllRead}>
                  <CheckCheck size={14} /> Mark all read
                </Btn>
              )}
              <Btn onClick={openModal}>
                <Plus size={16} /> Add Notification
              </Btn>
            </div>
          }
        />

        {notifications.length === 0 ? (
          <Empty message="No notifications yet." />
        ) : (
          <Table
            headers={["Title", "Message", "Type", "Read", "Date", "Action"]}
          >
            {notifications.map(n => (
              <TR key={n.id}>
                <TD>
                  <span className={n.is_read ? "text-slate-500" : "font-bold text-slate-800 dark:text-white"}>
                    {n.title}
                  </span>
                </TD>
                <TD>
                  <span className="max-w-xs truncate block text-slate-500 dark:text-slate-400">
                    {n.message}
                  </span>
                </TD>
                <TD>
                  <Badge status={n.type} />
                </TD>
                <TD>
                  <span className={`text-xs font-semibold ${n.is_read ? "text-green-600" : "text-amber-600"}`}>
                    {n.is_read ? "Yes" : "No"}
                  </span>
                </TD>
                <TD className="whitespace-nowrap text-xs text-slate-400">
                  {fmtDateTime(n.created_at)}
                </TD>
                <TD>
                  {!n.is_read && (
                    <Btn variant="ghost" size="sm" onClick={() => markOneRead(n.id)}>
                      <Bell size={13} /> Mark read
                    </Btn>
                  )}
                </TD>
              </TR>
            ))}
          </Table>
        )}
      </Card>

      {/* Add Notification Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Notification">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Title" required>
            <input
              className={inp}
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Notification title"
              required
            />
          </Field>

          <Field label="Message" required>
            <textarea
              className={inp + " min-h-[80px] resize-y"}
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder="Notification message"
              required
            />
          </Field>

          <Field label="Type" required>
            <select
              className={sel}
              value={type}
              onChange={e => setType(e.target.value)}
              required
            >
              {TYPES.map(t => (
                <option key={t} value={t}>
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Link (optional)">
            <input
              className={inp}
              type="text"
              value={link}
              onChange={e => setLink(e.target.value)}
              placeholder="/admin/orders"
            />
          </Field>

          <div className="flex justify-end gap-3 pt-2">
            <Btn variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Btn>
            <Btn type="submit" disabled={saving}>
              {saving ? "Saving…" : "Create Notification"}
            </Btn>
          </div>
        </form>
      </Modal>
    </PageWrap>
  );
}
