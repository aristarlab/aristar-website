import { z } from "zod";
import { apiError, currentAdmin, isSameOrigin } from "@/lib/server/admin/auth";
import { taxonomy } from "@/lib/server/admin/taxonomy";
import { isMessageId, setMailStatus } from "@/lib/server/gmail";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await currentAdmin())) return apiError(401, "unauthorized", "로그인이 필요합니다.");
  if (!isSameOrigin(request)) return apiError(403, "forbidden", "허용되지 않은 요청입니다.");

  const form = await request.formData().catch(() => null);
  const input = z
    .object({ id: z.string().refine(isMessageId), status: z.enum(taxonomy().statuses) })
    .safeParse({ id: (await params).id, status: form?.get("status") });
  if (!input.success) return apiError(400, "invalid_input", "입력이 올바르지 않습니다.");

  const result = await setMailStatus(input.data.id, input.data.status);
  if (result.state === "disconnected")
    return apiError(503, "not_connected", "메일이 아직 연결되지 않았습니다.");
  if (result.state === "error") return apiError(502, "gmail_error", result.message);
  if (!result.data) return apiError(404, "not_found", "메일을 찾지 못했습니다.");
  return Response.json(
    { status: input.data.status },
    { headers: { "Cache-Control": "no-store" } },
  );
}
