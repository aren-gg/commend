import { canTranscribe } from "@/lib/config";
import { deleteRecording, MAX_AUDIO_BYTES, readRecording, saveRecording } from "@/server/references";

type Context = { params: Promise<{ token: string; question: string }> };

export async function GET(request: Request, { params }: Context) {
  const { token, question } = await params;
  const recording = await readRecording(token, question);
  if (!recording) return new Response("Not found", { status: 404 });
  const audio = Buffer.from(recording.audio);
  const headers: Record<string, string> = {
    "Content-Type": recording.mime,
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, no-store",
  };
  // Safari only plays audio from servers that answer range requests.
  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get("range") ?? "");
  if (!range) return new Response(audio, { headers });
  const start = Number(range[1]);
  const end = Math.min(range[2] ? Number(range[2]) : audio.length - 1, audio.length - 1);
  if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${audio.length}` } });
  headers["Content-Range"] = `bytes ${start}-${end}/${audio.length}`;
  return new Response(audio.subarray(start, end + 1), { status: 206, headers });
}

export async function PUT(request: Request, { params }: Context) {
  const { token, question } = await params;
  // Recordings only help when they can be turned into text.
  if (!canTranscribe()) return Response.json({ ok: false, error: "Recording is switched off here. Type your answer instead." }, { status: 403 });
  if (Number(request.headers.get("content-length")) > MAX_AUDIO_BYTES) {
    return Response.json({ ok: false, error: "The recording is too long. Keep it under two minutes." }, { status: 413 });
  }
  const audio = new Uint8Array(await request.arrayBuffer());
  const result = await saveRecording(token, question, request.headers.get("content-type") ?? "", audio);
  return Response.json(result, { status: result.ok ? 200 : 400 });
}

export async function DELETE(_request: Request, { params }: Context) {
  const { token, question } = await params;
  const result = await deleteRecording(token, question);
  return Response.json(result, { status: result.ok ? 200 : 400 });
}
