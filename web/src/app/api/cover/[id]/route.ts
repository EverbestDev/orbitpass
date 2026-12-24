import { readCover } from "@/lib/cover-store";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const bytes = await readCover(Number((await params).id));
  if (!bytes) return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  return new Response(new Uint8Array(bytes), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "no-cache" } });
}
