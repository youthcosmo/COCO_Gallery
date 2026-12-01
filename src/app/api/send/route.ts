import { Resend } from "resend";

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export async function POST(request: Request) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const contactEmail = process.env.CONTACT_EMAIL?.trim();

  if (!apiKey || !contactEmail) {
    return Response.json(
      { error: "버셀(또는 .env)에 RESEND_API_KEY · CONTACT_EMAIL 이 있는지 확인하세요" },
      { status: 500 }
    );
  }

  let body: { name?: unknown; message?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "잘못된 요청 형식입니다." }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (!name || !message) {
    return Response.json(
      { error: "이름과 하고 싶은 말을 모두 입력해 주세요." },
      { status: 400 }
    );
  }

  try {
    // 함수 내부에서 Resend 인스턴스 생성 (빌드 시 환경변수 누락 방지)
    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send({
      from: "onboarding@resend.dev",
      to: contactEmail,
      subject: `[COCO Gallery] ${name}님의 연락이 도착했습니다`,
      text: `보낸 분: ${name}\n\n하고 싶은 말:\n${message}`,
      html: `
        <div style="font-family: sans-serif; line-height: 1.6; color: #3D234A;">
          <h2 style="color: #613F75; margin-bottom: 12px;">COCO Gallery 연락하기 메시지</h2>
          <p><strong>이름:</strong> ${escapeHtml(name)}</p>
          <p><strong>하고 싶은 말:</strong></p>
          <div style="background: #F7E7EE; padding: 14px 16px; border-radius: 12px; white-space: pre-wrap;">${escapeHtml(message)}</div>
        </div>
      `,
    });

    if (error) {
      return Response.json(
        { error: error.message },
        { status: error.statusCode ?? 500 }
      );
    }

    return Response.json({ ok: true, id: data?.id });
  } catch (err) {
    const errorMessage =
      err instanceof Error ? err.message : "메일 전송 중 오류가 발생했습니다.";
    return Response.json({ error: errorMessage }, { status: 500 });
  }
}
