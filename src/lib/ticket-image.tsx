import { ImageResponse } from "next/og";

// Gambar tiket antrean (PNG) yang meniru kartu sukses di halaman home.
// Dipakai untuk lampiran WhatsApp dan untuk pratinjau di /api/ticket.

const RED = "#b52e25";
const INK = "#24211e";
const MUTED = "#888176";
const PAPER = "#f7f5f0";
const CARD = "#fffefa";
const LINE = "#e9e5dd";

const FLAME_PATH =
  "M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z";

export type TicketImageData = {
  name: string;
  ticket: string;
  statusLabel: string;
};

export function renderTicketImage({ name, ticket, statusLabel }: TicketImageData) {
  const dateLabel = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: PAPER,
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            width: 640,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            padding: "56px 56px 48px",
            borderRadius: 32,
            background: CARD,
            border: "2px solid rgba(65, 53, 38, 0.08)",
            boxShadow: "0 30px 80px rgba(49, 37, 19, 0.12)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 56,
                height: 56,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 999,
                background: RED,
              }}
            >
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d={FLAME_PATH} />
              </svg>
            </div>
            <div style={{ display: "flex", fontSize: 30, fontWeight: 800, letterSpacing: 2, color: INK }}>
              GYU<span style={{ color: RED }}>-</span>KAKU
            </div>
          </div>

          <div style={{ display: "flex", marginTop: 40, fontSize: 18, fontWeight: 700, letterSpacing: 4, color: MUTED }}>
            NOMOR ANTREAN
          </div>
          <div style={{ display: "flex", marginTop: 6, fontSize: 150, fontWeight: 800, letterSpacing: -6, lineHeight: 1.1, color: RED }}>
            {ticket}
          </div>

          <div style={{ display: "flex", alignItems: "center", width: "100%", marginTop: 28, gap: 14 }}>
            <div style={{ display: "flex", flex: 1, borderTop: `2px dashed ${LINE}` }} />
            <div style={{ display: "flex", width: 12, height: 12, borderRadius: 999, background: LINE }} />
            <div style={{ display: "flex", flex: 1, borderTop: `2px dashed ${LINE}` }} />
          </div>

          <div style={{ display: "flex", flexDirection: "column", width: "100%", marginTop: 28, gap: 20, fontSize: 24 }}>
            {[
              ["Nama", name],
              ["Status", statusLabel],
              ["Tanggal", dateLabel],
            ].map(([label, value]) => (
              <div key={label} style={{ display: "flex", justifyContent: "space-between", gap: 24 }}>
                <span style={{ color: MUTED }}>{label}</span>
                <span style={{ color: label === "Status" ? RED : INK, fontWeight: 700, textAlign: "right" }}>{value}</span>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", marginTop: 40, fontSize: 20, color: MUTED }}>
            Tunjukkan tiket ini ke staf kami.
          </div>
        </div>
      </div>
    ),
    { width: 800, height: 1000 },
  );
}
