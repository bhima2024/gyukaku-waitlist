"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowRight, Check, Clock3, Flame, UsersRound } from "lucide-react";
import { useWaitlist } from "@/lib/use-waitlist";
import {
  addWaitlistEntry,
  formatQueueNumber,
  type WaitlistEntry,
} from "@/lib/waitlist";

export default function Home() {
  const { entries, ready, error, todayDateKey } = useWaitlist();
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [submittedEntry, setSubmittedEntry] = useState<WaitlistEntry | null>(null);
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const todayEntries = entries.filter((entry) => entry.dateKey === todayDateKey);
  const waitingEntries = todayEntries.filter((entry) => entry.status === "waiting");
  const activeEntry = submittedEntry
    ? entries.find((entry) => entry.id === submittedEntry.id) ?? submittedEntry
    : null;
  const position = submittedEntry
    ? waitingEntries
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .findIndex((entry) => entry.id === submittedEntry.id) + 1
    : 0;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const cleanName = name.trim();
    const cleanWhatsapp = whatsapp.trim();
    const digits = cleanWhatsapp.replace(/\D/g, "");

    if (cleanName.length < 2) {
      setFormError("Masukkan nama minimal 2 karakter.");
      return;
    }
    if (!/^[+\d\s()-]+$/.test(cleanWhatsapp) || digits.length < 9 || digits.length > 15) {
      setFormError("Masukkan nomor WhatsApp yang valid, termasuk kode negara bila perlu.");
      return;
    }

    setIsSubmitting(true);
    try {
      setSubmittedEntry(addWaitlistEntry(cleanName, cleanWhatsapp));
    } catch {
      setFormError("Pendaftaran belum berhasil disimpan. Coba lagi sebentar.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="public-page">
      <header className="site-header">
        <Link className="brand" href="/" aria-label="GYU-KAKU beranda">
          <span className="brand-mark"><Flame size={20} strokeWidth={2.2} /></span>
          <span className="brand-name">GYU<span>-</span>KAKU</span>
          <span className="brand-tag">JAPANESE BBQ</span>
        </Link>
        <Link className="header-link" href="/admin">
          <span>Dashboard admin</span><ArrowRight size={16} />
        </Link>
      </header>

      <section className="public-main">
        <div className="intro-panel">
          <span className="eyebrow"><span className="eyebrow-dot" /> GOOD FOOD, GOOD COMPANY</span>
          <h1>Momen yakiniku,<br /><em>lebih seru</em> bersama.</h1>
          <p className="intro-copy">
            Nikmati Japanese BBQ bersama orang tersayang. Daftar antrean dulu, lalu kami siapkan
            meja terbaik untukmu.
          </p>
          <div className="intro-note">
            <div className="note-icon"><Clock3 size={19} /></div>
            <p><strong>Antre tanpa khawatir.</strong><br />Pantau nomor antreanmu dari sini.</p>
          </div>
          <div className="intro-decoration" aria-hidden="true">
            <span className="deco-ring deco-ring-one" />
            <span className="deco-ring deco-ring-two" />
            <span className="deco-label">YAKINIKU<br />MADE FOR<br />SHARING</span>
            <span className="deco-spark">✳</span>
          </div>
        </div>

        <div className="form-column">
          {submittedEntry ? (
            <section className="registration-card success-card" aria-live="polite">
              <div className="success-icon"><Check size={26} strokeWidth={2.5} /></div>
              <span className="eyebrow">PENDAFTARAN BERHASIL</span>
              <h2>Yuk, siap-siap<br />makan enak.</h2>
              <p className="card-subtitle">Simpan nomor antreanmu dan tunjukkan ke staf kami.</p>
              <div className="ticket-number">{formatQueueNumber(submittedEntry.queueNumber)}</div>
              <div className="ticket-divider"><span /><i /><span /></div>
              <div className="ticket-details">
                <span>Nama</span><strong>{submittedEntry.name}</strong>
                <span>Status antrean</span>
                <strong>
                  {activeEntry?.status === "called"
                    ? "Sedang dipanggil"
                    : activeEntry?.status === "served"
                      ? "Selesai dilayani"
                      : activeEntry?.status === "cancelled"
                        ? "Dibatalkan"
                        : position > 0
                          ? `${position} dari ${waitingEntries.length}`
                          : "Menunggu pembaruan"}
                </strong>
              </div>
              <p className="ticket-hint"><UsersRound size={15} /> Kami akan memanggil nomor antreanmu.</p>
              <button
                className="text-button"
                type="button"
                onClick={() => {
                  setSubmittedEntry(null);
                  setName("");
                  setWhatsapp("");
                }}
              >
                Daftarkan antrean lain
              </button>
            </section>
          ) : (
            <section className="registration-card">
              <div className="card-heading">
                <span className="eyebrow">DAFTAR ANTREAN</span>
                <span className="open-pill"><span /> BUKA</span>
              </div>
              <h2>Meja enak<br />tinggal selangkah.</h2>
              <p className="card-subtitle">Isi data singkatmu untuk mendapatkan nomor antrean.</p>

              {error && <p className="form-alert" role="alert">{error}</p>}
              <form className="waitlist-form" onSubmit={handleSubmit}>
                <label htmlFor="guest-name">Nama lengkap</label>
                <input
                  autoComplete="name"
                  id="guest-name"
                  maxLength={80}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Contoh: Bima Pratama"
                  required
                  value={name}
                />
                <label htmlFor="guest-whatsapp">Nomor WhatsApp</label>
                <div className="phone-input">
                  <span className="phone-prefix">ID</span>
                  <input
                    autoComplete="tel"
                    id="guest-whatsapp"
                    inputMode="tel"
                    maxLength={16}
                    onChange={(event) => setWhatsapp(
                      // Hanya angka; tanda + hanya boleh di depan (kode negara).
                      event.target.value.replace(/[^\d+]/g, "").replace(/(?!^)\+/g, ""),
                    )}
                    pattern="\+?[0-9]*"
                    placeholder="081234567890"
                    required
                    type="tel"
                    value={whatsapp}
                  />
                </div>
                {formError && <p className="form-alert" role="alert">{formError}</p>}
                <button className="submit-button" disabled={!ready || isSubmitting || Boolean(error)} type="submit">
                  <span>{isSubmitting ? "Menyimpan..." : "Ambil nomor antrean"}</span>
                  <ArrowRight size={18} />
                </button>
              </form>

              <div className="queue-summary">
                <span className="queue-summary-icon"><UsersRound size={17} /></span>
                <span><strong>{waitingEntries.length}</strong> grup sedang menunggu</span>
                <span className="queue-summary-live"><i /> LIVE</span>
              </div>
              <p className="privacy-note">Nomor WhatsApp hanya digunakan untuk keperluan antrean.</p>
            </section>
          )}
          <p className="prototype-note">Prototype • data tersimpan di browser ini</p>
        </div>
      </section>

      <footer className="site-footer">
        <span>© GYU-KAKU · JAPANESE BBQ</span>
        <span>Lebih sedikit antre. Lebih banyak yakiniku.</span>
      </footer>
    </main>
  );
}
