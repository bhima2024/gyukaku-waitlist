import { z } from "zod";

export const WAITLIST_STORAGE_KEY = "gyukaku-waitlist-v1";
export const WAITLIST_UPDATED_EVENT = "gyukaku-waitlist-updated";

export const entryStatuses = ["waiting", "called", "served", "cancelled"] as const;

export type EntryStatus = (typeof entryStatuses)[number];

export type WaitlistEntry = {
  id: string;
  queueNumber: number;
  name: string;
  whatsapp: string;
  createdAt: string;
  dateKey: string;
  status: EntryStatus;
  sortOrder: number;
};

const entrySchema = z.object({
  id: z.string(),
  queueNumber: z.number().int().positive(),
  name: z.string(),
  whatsapp: z.string(),
  createdAt: z.string(),
  dateKey: z.string(),
  status: z.enum(entryStatuses),
  sortOrder: z.number().int(),
});

// crypto.randomUUID hanya ada di secure context (https / localhost).
// Saat prototype dibuka dari HP lewat http://192.168.x.x, pakai fallback.
function createId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatQueueNumber(queueNumber: number) {
  return `A${String(queueNumber).padStart(3, "0")}`;
}

export function readWaitlist(): WaitlistEntry[] {
  const stored = window.localStorage.getItem(WAITLIST_STORAGE_KEY);
  if (!stored) return [];

  const parsed: unknown = JSON.parse(stored);
  const result = z.array(entrySchema).safeParse(parsed);
  if (!result.success) {
    throw new Error("Data antrean tersimpan tidak valid. Hapus data prototype lalu coba lagi.");
  }
  return result.data;
}

function saveWaitlist(entries: WaitlistEntry[]) {
  window.localStorage.setItem(WAITLIST_STORAGE_KEY, JSON.stringify(entries));
  window.dispatchEvent(new Event(WAITLIST_UPDATED_EVENT));
}

export function addWaitlistEntry(name: string, whatsapp: string) {
  const entries = readWaitlist();
  const dateKey = getLocalDateKey();
  const todayEntries = entries.filter((entry) => entry.dateKey === dateKey);
  const queueNumber = todayEntries.reduce(
    (highest, entry) => Math.max(highest, entry.queueNumber),
    0,
  ) + 1;
  const sortOrder = todayEntries
    .filter((entry) => entry.status === "waiting")
    .reduce((highest, entry) => Math.max(highest, entry.sortOrder), 0) + 1;

  const entry: WaitlistEntry = {
    id: createId(),
    queueNumber,
    name,
    whatsapp,
    createdAt: new Date().toISOString(),
    dateKey,
    status: "waiting",
    sortOrder,
  };

  saveWaitlist([...entries, entry]);
  return entry;
}

export function updateEntryStatus(id: string, status: EntryStatus) {
  const entries = readWaitlist();
  const target = entries.find((entry) => entry.id === id);
  if (!target) throw new Error("Data antrean tidak ditemukan. Muat ulang halaman.");

  const nextSortOrder = status === "waiting"
    ? entries
      .filter((entry) => entry.dateKey === target.dateKey && entry.status === "waiting")
      .reduce((highest, entry) => Math.max(highest, entry.sortOrder), 0) + 1
    : target.sortOrder;

  saveWaitlist(entries.map((entry) => (
    entry.id === id ? { ...entry, status, sortOrder: nextSortOrder } : entry
  )));
}

export function moveWaitlistEntry(id: string, direction: -1 | 1) {
  const entries = readWaitlist();
  const target = entries.find((entry) => entry.id === id);
  if (!target || target.status !== "waiting") {
    throw new Error("Hanya antrean yang menunggu yang dapat diurutkan.");
  }

  const waitingEntries = entries
    .filter((entry) => entry.dateKey === target.dateKey && entry.status === "waiting")
    .sort((a, b) => a.sortOrder - b.sortOrder || a.queueNumber - b.queueNumber);
  const currentIndex = waitingEntries.findIndex((entry) => entry.id === id);
  const nextIndex = currentIndex + direction;
  if (nextIndex < 0 || nextIndex >= waitingEntries.length) return;

  [waitingEntries[currentIndex], waitingEntries[nextIndex]] = [
    waitingEntries[nextIndex],
    waitingEntries[currentIndex],
  ];
  const sortOrders = new Map(waitingEntries.map((entry, index) => [entry.id, index + 1]));

  saveWaitlist(entries.map((entry) => (
    sortOrders.has(entry.id)
      ? { ...entry, sortOrder: sortOrders.get(entry.id)! }
      : entry
  )));
}
