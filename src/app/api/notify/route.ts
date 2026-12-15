// Meneruskan notifikasi ke gateway go-whatsapp-web-multidevice (GOWA).
// Tidak menyimpan apa pun: route ini hanya ada agar kredensial gateway
// tidak terekspos ke browser dan gambar tiket bisa dibuat di server.

import { renderTicketImage } from "@/lib/ticket-image";

type GatewayResult = { ok: true } | { ok: false; error: string };

function normalizeIndonesianNumber(raw: string) {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
}

function gatewayConfig() {
  const baseUrl = (process.env.WA_GATEWAY_URL ?? "http://localhost:3001").replace(/\/+$/, "");
  const headers: Record<string, string> = {};
  if (process.env.WA_BASIC_AUTH) {
    headers.Authorization = `Basic ${Buffer.from(process.env.WA_BASIC_AUTH).toString("base64")}`;
  }
  if (process.env.WA_DEVICE_ID) headers["X-Device-Id"] = process.env.WA_DEVICE_ID;
  return { baseUrl, headers };
}

async function callGateway(path: string, init: { headers?: Record<string, string>; body: BodyInit }): Promise<GatewayResult> {
  const { baseUrl, headers } = gatewayConfig();
  try {
    const res = await fetch(`${baseUrl}${path}`, {
      method: "POST",
      headers: { ...headers, ...init.headers },
      body: init.body,
    });
    if (res.ok) return { ok: true };
    const data = (await res.json().catch(() => null)) as { code?: string; message?: string } | null;
    if (res.status === 401) return { ok: false, error: "Login ke gateway ditolak. Cek WA_BASIC_AUTH." };
    if (res.status === 409) return { ok: false, error: "WhatsApp belum tersambung. Scan QR di dashboard gateway." };
    return { ok: false, error: data?.message ?? `Gateway membalas HTTP ${res.status}.` };
  } catch {
    return { ok: false, error: `Gateway WhatsApp tidak dapat dihubungi di ${baseUrl}. Pastikan sudah berjalan.` };
  }
}

export async function POST(request: Request) {
  let body: { target?: unknown; message?: unknown; name?: unknown; ticket?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Body tidak valid." }, { status: 400 });
  }

  const target = typeof body.target === "string" ? normalizeIndonesianNumber(body.target) : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 40) : "";
  const ticket = typeof body.ticket === "string" ? body.ticket.trim().slice(0, 8) : "";
  if (target.length < 9 || target.length > 15 || !message) {
    return Response.json({ ok: false, error: "Nomor atau pesan tidak valid." }, { status: 400 });
  }
  const phone = `${target}@s.whatsapp.net`;

  // 1) Coba kirim gambar tiket dengan pesan sebagai caption.
  let imageError = "Data tiket tidak lengkap.";
  if (name && ticket) {
    try {
      const png = await renderTicketImage({ name, ticket, statusLabel: "Sedang dipanggil" }).arrayBuffer();
      const form = new FormData();
      form.append("phone", phone);
      form.append("caption", message);
      form.append("image", new Blob([png], { type: "image/png" }), `tiket-${ticket}.png`);
      const sent = await callGateway("/send/image", { body: form });
      if (sent.ok) return Response.json({ ok: true, withImage: true });
      imageError = sent.error;
    } catch {
      imageError = "Gambar tiket gagal dibuat.";
    }
  }

  // 2) Cadangan: kirim teks saja.
  const sent = await callGateway("/send/message", {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone, message }),
  });
  if (!sent.ok) {
    return Response.json({ ok: false, error: sent.error }, { status: 502 });
  }
  return Response.json({ ok: true, withImage: false, imageError });
}
