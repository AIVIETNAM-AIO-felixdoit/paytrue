import { runAgent } from "@/lib/agent";
import type { AgentEvent, Doc, DocKind } from "@/lib/types";

export const maxDuration = 300;

const KINDS: DocKind[] = ["ad", "contract", "receipt", "other"];
const LANGUAGES = ["Vietnamese", "Indonesian", "Filipino", "Nepali", "Bengali", "Hindi", "Burmese", "Thai", "Spanish"];
const MAX_TEXT = 20_000;
const MAX_IMAGE = 1_400_000;

// Best effort: each server instance keeps its own count.
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  if (recent.length >= 12) return true;
  hits.set(ip, [...recent, now]);
  return false;
}

function parse(body: unknown): { docs: Doc[]; language: string } | string {
  const b = body as { docs?: unknown; language?: unknown } | null;
  if (!Array.isArray(b?.docs) || b.docs.length < 1 || b.docs.length > 5) return "Send 1 to 5 documents.";
  if (typeof b.language !== "string" || !LANGUAGES.includes(b.language)) return "Unknown language.";
  const docs: Doc[] = [];
  for (const [i, d] of (b.docs as Record<string, unknown>[]).entries()) {
    const text = typeof d?.text === "string" ? d.text : "";
    const image = typeof d?.image === "string" ? d.image : undefined;
    if (image && (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image) || image.length > MAX_IMAGE)) return "Photos must be JPEG, PNG or WebP under 1 MB.";
    if (!image && !text.trim()) return "One of the documents is empty.";
    if (text.length > MAX_TEXT) return "One of the documents is too long.";
    const kind = KINDS.includes(d.kind as DocKind) ? (d.kind as DocKind) : "other";
    const title = String(d.title ?? "Document").replace(/[<>"\n]/g, " ").slice(0, 60);
    docs.push({ id: /^[a-z0-9-]{1,20}$/.test(String(d.id)) ? String(d.id) : `doc${i + 1}`, kind, title, text, image });
  }
  if (new Set(docs.map((d) => d.id)).size !== docs.length) return "Document ids must be unique.";
  return { docs, language: b.language };
}

export async function POST(req: Request) {
  if (!process.env.MODEL_API_KEY) return Response.json({ error: "The live check is not set up on this server." }, { status: 503 });
  const input = parse(await req.json().catch(() => null));
  if (typeof input === "string") return Response.json({ error: input }, { status: 400 });
  const ip = req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  if (limited(ip)) return Response.json({ error: "Too many checks from this connection. Try again in an hour." }, { status: 429 });

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(c) {
      let open = true;
      const emit = (e: AgentEvent) => { if (open) try { c.enqueue(enc.encode(JSON.stringify(e) + "\n")); } catch { open = false; } };
      try { await runAgent(input.docs, input.language, emit); }
      catch (e) {
        console.error("check failed:", e instanceof Error ? e.message : e);
        emit({ t: "error", text: "The check stopped before it finished. Please try again." });
      }
      if (open) c.close();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });
}
