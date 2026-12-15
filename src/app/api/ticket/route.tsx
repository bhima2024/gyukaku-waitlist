import { renderTicketImage } from "@/lib/ticket-image";

// Pratinjau gambar tiket di browser, contoh:
// http://localhost:3000/api/ticket?name=Bima%20Pratama&ticket=A003
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  return renderTicketImage({
    name: (searchParams.get("name") ?? "Bima Pratama").slice(0, 40),
    ticket: (searchParams.get("ticket") ?? "A003").slice(0, 8),
    statusLabel: "Sedang dipanggil",
  });
}
