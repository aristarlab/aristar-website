import { apiError, currentAdmin } from "@/lib/server/admin/auth";
import { getMail } from "@/lib/server/gmail";

/** 목록에서 메일을 펼칠 때 본문을 읽는다. 본문은 저장하지 않는다. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await currentAdmin())) return apiError(401, "unauthorized", "로그인이 필요합니다.");
  const source = await getMail((await params).id);
  if (source.state === "disconnected")
    return apiError(503, "not_connected", "메일이 아직 연결되지 않았습니다.");
  if (source.state === "error") return apiError(502, "gmail_error", source.message);
  if (!source.data) return apiError(404, "not_found", "메일을 찾지 못했습니다.");
  const { body, attachments, fromEmail, threadId } = source.data;
  return Response.json(
    { body, attachments, fromEmail, threadId },
    { headers: { "Cache-Control": "no-store" } },
  );
}
