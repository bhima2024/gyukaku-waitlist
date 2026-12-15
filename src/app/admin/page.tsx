"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  CheckCheck,
  Clock3,
  Flame,
  MessageCircle,
  Phone,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";
import { sendCallNotification } from "@/lib/notify";
import { useWaitlist } from "@/lib/use-waitlist";
import {
  formatQueueNumber,
  moveWaitlistEntry,
  updateEntryStatus,
  type EntryStatus,
  type WaitlistEntry,
} from "@/lib/waitlist";

type QueueFilter = "all" | "active" | "served" | "cancelled";

const statusLabels: Record<EntryStatus, string> = {
  waiting: "Menunggu",
  called: "Dipanggil",
  served: "Selesai",
  cancelled: "Batal",
};

export default function AdminPage() {
  const { entries, ready, error, todayDateKey, todayDateLabel } = useWaitlist();
  const [filter, setFilter] = useState<QueueFilter>("all");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [sendingIds, setSendingIds] = useState<string[]>([]);
  const todayEntries = entries.filter((entry) => entry.dateKey === todayDateKey);
  const waitingEntries = todayEntries
    .filter((entry) => entry.status === "waiting")
    .sort((a, b) => a.sortOrder - b.sortOrder || a.queueNumber - b.queueNumber);
  const calledEntries = todayEntries.filter((entry) => entry.status === "called");
  const calledEntry = calledEntries[0];

  const visibleEntries = todayEntries
    .filter((entry) => {
      if (filter === "active") return entry.status === "waiting" || entry.status === "called";
      if (filter === "served") return entry.status === "served";
      if (filter === "cancelled") return entry.status === "cancelled";
      return true;
    })
    .sort((a, b) => {
      const activeA = a.status === "waiting" || a.status === "called";
      const activeB = b.status === "waiting" || b.status === "called";
      if (activeA && activeB) {
        if (a.status !== b.status) return a.status === "called" ? -1 : 1;
        return a.sortOrder - b.sortOrder || a.queueNumber - b.queueNumber;
      }
      if (activeA !== activeB) return activeA ? -1 : 1;
      return b.queueNumber - a.queueNumber;
    });

  function runQueueAction(action: () => void) {
    setActionError("");
    try {
      action();
    } catch {
      setActionError("Perubahan antrean gagal disimpan. Muat ulang halaman dan coba lagi.");
    }
  }

  async function notifyEntry(entry: WaitlistEntry) {
    const ticket = formatQueueNumber(entry.queueNumber);
    setSendingIds((ids) => [...ids, entry.id]);
    setNotice(null);
    try {
      const result = await sendCallNotification(entry);
      setNotice(result.withImage
        ? { kind: "ok", text: `Tiket dan notifikasi WhatsApp terkirim ke ${entry.name} (${ticket}).` }
        : { kind: "ok", text: `Pesan teks terkirim ke ${entry.name} (${ticket}), tapi gambar tiket gagal: ${result.imageError ?? "tanpa alasan"}` });
    } catch (err) {
      const reason = err instanceof Error ? err.message : "Notifikasi gagal dikirim.";
      setNotice({ kind: "error", text: `WA ke ${entry.name} (${ticket}) gagal: ${reason}` });
    } finally {
      setSendingIds((ids) => ids.filter((id) => id !== entry.id));
    }
  }

  function callEntry(entry: WaitlistEntry) {
    setActionError("");
    try {
      updateEntryStatus(entry.id, "called");
    } catch {
      setActionError("Perubahan antrean gagal disimpan. Muat ulang halaman dan coba lagi.");
      return;
    }
    void notifyEntry(entry);
  }

  function handleCallNext() {
    const nextEntry = waitingEntries[0];
    if (nextEntry) callEntry(nextEntry);
  }

  const servedCount = todayEntries.filter((entry) => entry.status === "served").length;
  const activeCount = waitingEntries.length + calledEntries.length;

  return (
    <main className="admin-page">
      <aside className="admin-sidebar">
        <Link className="brand admin-brand" href="/">
          <span className="brand-mark"><Flame size={20} strokeWidth={2.2} /></span>
          <span className="brand-name">GYU<span>-</span>KAKU</span>
        </Link>
        <div className="sidebar-divider" />
        <span className="sidebar-caption">RESTAURANT</span>
        <div className="restaurant-card">
          <span className="restaurant-avatar">G</span>
          <span><strong>GYU-KAKU</strong><small>Japanese BBQ</small></span>
          <span className="restaurant-live" />
        </div>
        <span className="sidebar-caption sidebar-menu-caption">MENU</span>
        <div className="sidebar-link active"><UsersRound size={17} /> Antrean</div>
        <Link className="sidebar-link" href="/"><ArrowLeft size={17} /> Halaman pendaftaran</Link>
        <div className="sidebar-bottom">
          <div className="prototype-badge"><span /> MODE PROTOTYPE</div>
          <p>Data antrean hanya tersimpan di browser ini.</p>
        </div>
      </aside>

      <section className="admin-content">
        <header className="admin-topbar">
          <span className="breadcrumb">GYU-KAKU <b>/</b> <strong>Antrean</strong></span>
          <Link className="view-public-link" href="/">Lihat halaman pelanggan <ArrowLeft size={15} /></Link>
        </header>

        <div className="dashboard-body">
          <div className="dashboard-heading">
            <div>
              <span className="eyebrow">RINGKASAN HARI INI</span>
              <h1>Antrean pelanggan</h1>
              <p>Kelola antrean dan panggil pelanggan berikutnya.</p>
            </div>
            <span className="today-date"><Clock3 size={15} /> {todayDateLabel || "Memuat tanggal..."}</span>
          </div>

          <div className="stats-grid">
            <article className="stat-card">
              <span className="stat-icon stat-icon-dark"><UsersRound size={18} /></span>
              <span className="stat-label">Total terdaftar</span>
              <strong>{todayEntries.length}</strong>
              <small>grup hari ini</small>
            </article>
            <article className="stat-card">
              <span className="stat-icon stat-icon-amber"><Clock3 size={18} /></span>
              <span className="stat-label">Menunggu</span>
              <strong>{waitingEntries.length}</strong>
              <small>grup dalam antrean</small>
            </article>
            <article className="stat-card">
              <span className="stat-icon stat-icon-green"><CheckCheck size={18} /></span>
              <span className="stat-label">Selesai dilayani</span>
              <strong>{servedCount}</strong>
              <small>grup hari ini</small>
            </article>
          </div>

          <section className="now-serving-card">
            <div className="now-serving-copy">
              <span className="now-serving-label"><span /> SEDANG DIPANGGIL</span>
              {calledEntry ? (
                <>
                  <strong className="now-serving-ticket">{formatQueueNumber(calledEntry.queueNumber)}</strong>
                  <span className="now-serving-name">{calledEntry.name}</span>
                </>
              ) : (
                <>
                  <strong className="now-serving-empty">Belum ada</strong>
                  <span className="now-serving-name">Panggil antrean berikutnya saat siap.</span>
                </>
              )}
            </div>
            <button
              className="call-next-button"
              disabled={!waitingEntries.length || Boolean(error)}
              onClick={handleCallNext}
              type="button"
            >
              <span className="call-next-icon"><ArrowRightIcon /></span>
              <span>Panggil antrean berikutnya<small>{waitingEntries.length ? `${waitingEntries.length} grup menunggu` : "Belum ada antrean menunggu"}</small></span>
            </button>
          </section>

          <section className="queue-panel">
            <div className="queue-panel-heading">
              <div>
                <h2>Daftar antrean</h2>
                <p>{activeCount} antrean aktif hari ini</p>
              </div>
              <div className="filter-tabs" role="tablist" aria-label="Filter antrean">
                {([
                  ["all", "Semua"],
                  ["active", "Aktif"],
                  ["served", "Selesai"],
                  ["cancelled", "Batal"],
                ] as const).map(([key, label]) => (
                  <button
                    aria-selected={filter === key}
                    className={filter === key ? "filter-tab selected" : "filter-tab"}
                    key={key}
                    onClick={() => setFilter(key)}
                    role="tab"
                    type="button"
                  >
                    {label}{key === "active" ? <span>{activeCount}</span> : null}
                  </button>
                ))}
              </div>
            </div>

            {error && <p className="dashboard-alert" role="alert">{error}</p>}
            {actionError && <p className="dashboard-alert" role="alert">{actionError}</p>}
            {notice && (
              <p
                className={notice.kind === "ok" ? "dashboard-notice" : "dashboard-alert"}
                role={notice.kind === "ok" ? "status" : "alert"}
              >
                {notice.text}
              </p>
            )}
            {!ready || !todayDateKey ? (
              <div className="queue-empty"><span className="empty-icon"><Clock3 size={20} /></span><strong>Memuat data antrean...</strong></div>
            ) : visibleEntries.length === 0 ? (
              <div className="queue-empty">
                <span className="empty-icon"><UsersRound size={20} /></span>
                <strong>{filter === "all" ? "Belum ada pendaftaran hari ini" : "Tidak ada antrean pada kategori ini"}</strong>
                <span>Pendaftaran baru akan muncul di sini secara otomatis.</span>
              </div>
            ) : (
              <div className="queue-table-wrap">
                <table className="queue-table">
                  <thead>
                    <tr><th>NO. ANTREAN</th><th>PELANGGAN</th><th>WAKTU DAFTAR</th><th>STATUS</th><th>AKSI</th></tr>
                  </thead>
                  <tbody>
                    {visibleEntries.map((entry) => (
                      <QueueRow
                        entry={entry}
                        key={entry.id}
                        isSending={sendingIds.includes(entry.id)}
                        onCall={() => callEntry(entry)}
                        onMove={(direction) => runQueueAction(() => moveWaitlistEntry(entry.id, direction))}
                        onNotify={() => void notifyEntry(entry)}
                        onStatusChange={(status) => runQueueAction(() => updateEntryStatus(entry.id, status))}
                        waitingEntries={waitingEntries}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          <p className="dashboard-prototype-note">Prototype mode · Data disimpan lokal di browser dan tidak tersinkron ke perangkat lain.</p>
        </div>
      </section>
    </main>
  );
}

function ArrowRightIcon() {
  return <ArrowUp size={18} />;
}

function QueueRow({
  entry,
  waitingEntries,
  isSending,
  onCall,
  onMove,
  onNotify,
  onStatusChange,
}: {
  entry: WaitlistEntry;
  waitingEntries: WaitlistEntry[];
  isSending: boolean;
  onCall: () => void;
  onMove: (direction: -1 | 1) => void;
  onNotify: () => void;
  onStatusChange: (status: EntryStatus) => void;
}) {
  const waitingIndex = waitingEntries.findIndex((item) => item.id === entry.id);
  const time = new Date(entry.createdAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

  return (
    <tr>
      <td><span className="queue-ticket">{formatQueueNumber(entry.queueNumber)}</span></td>
      <td>
        <div className="guest-cell">
          <span className="guest-avatar"><UserRound size={16} /></span>
          <span><strong>{entry.name}</strong><small><Phone size={12} /> {entry.whatsapp}</small></span>
        </div>
      </td>
      <td><span className="registration-time">{time}</span></td>
      <td><span className={`status-pill status-${entry.status}`}><i />{statusLabels[entry.status]}</span></td>
      <td>
        <div className="row-actions">
          {entry.status === "waiting" && (
            <>
              <button aria-label={`Pindahkan ${formatQueueNumber(entry.queueNumber)} ke atas`} className="icon-action" disabled={waitingIndex === 0} onClick={() => onMove(-1)} title="Geser ke atas" type="button"><ArrowUp size={15} /></button>
              <button aria-label={`Pindahkan ${formatQueueNumber(entry.queueNumber)} ke bawah`} className="icon-action" disabled={waitingIndex === waitingEntries.length - 1} onClick={() => onMove(1)} title="Geser ke bawah" type="button"><ArrowDown size={15} /></button>
              <button className="row-primary-action" onClick={onCall} type="button"><Check size={14} /> Panggil</button>
              <button aria-label={`Batalkan ${formatQueueNumber(entry.queueNumber)}`} className="icon-action icon-action-danger" onClick={() => onStatusChange("cancelled")} title="Batalkan antrean" type="button"><X size={15} /></button>
            </>
          )}
          {entry.status === "called" && (
            <>
              <button aria-label={`Kirim ulang WhatsApp ke ${entry.name}`} className="icon-action" disabled={isSending} onClick={onNotify} title={isSending ? "Mengirim WhatsApp..." : "Kirim ulang WhatsApp"} type="button"><MessageCircle size={15} /></button>
              <button className="row-primary-action row-finish-action" onClick={() => onStatusChange("served")} type="button"><CheckCheck size={14} /> Selesai</button>
              <button aria-label={`Batalkan ${formatQueueNumber(entry.queueNumber)}`} className="icon-action icon-action-danger" onClick={() => onStatusChange("cancelled")} title="Batalkan antrean" type="button"><X size={15} /></button>
            </>
          )}
          {(entry.status === "served" || entry.status === "cancelled") && <span className="no-actions">—</span>}
        </div>
      </td>
    </tr>
  );
}
