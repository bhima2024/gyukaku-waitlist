import { formatQueueNumber, type WaitlistEntry } from "@/lib/waitlist";

export function buildCallMessage(entry: WaitlistEntry) {
  return [
    `Halo ${entry.name}, giliran Anda sudah tiba! 🔥`,
    "",
    `Nomor antrean *${formatQueueNumber(entry.queueNumber)}* dipanggil sekarang.`,
    "Silakan menuju meja penerima tamu GYU-KAKU.",
    "",
    "Terima kasih telah menunggu.",
  ].join("\n");
}

export type NotifyResult = { withImage: boolean; imageError?: string };

export async function sendCallNotification(entry: WaitlistEntry): Promise<NotifyResult> {
  const res = await fetch("/api/notify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      target: entry.whatsapp,
      name: entry.name,
      ticket: formatQueueNumber(entry.queueNumber),
      message: buildCallMessage(entry),
    }),
  });
  const data = (await res.json().catch(() => null)) as
    | { ok?: boolean; error?: string; withImage?: boolean; imageError?: string }
    | null;
  if (!res.ok || !data?.ok) {
    throw new Error(data?.error ?? "Notifikasi gagal dikirim.");
  }
  return { withImage: Boolean(data.withImage), imageError: data.imageError };
}
