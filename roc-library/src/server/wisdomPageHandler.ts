import { checkWisdomText, listWisdomPages, saveWisdomPage, wisdomConfigured } from "@/utils/wisdomPageRecord";
import { clientAddress, createLimiter, json } from "@/server/http";

/** The Wisdom quiz tool's sentences: "list" reads the shown ones, "save" keeps one more. Open to everyone with no
    Human check (the owner's choice: those gathering them know each other), so it is only limited per address. */
const saves = createLimiter(60, 10 * 60 * 1000);
const lists = createLimiter(30, 10 * 60 * 1000);

export async function handleWisdomPage(request: Request): Promise<Response> {
  if (!wisdomConfigured()) return json({ message: "ระบบเก็บคำถามยังไม่ได้ตั้งค่าบนเซิร์ฟเวอร์" }, 503);

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json({ message: "ข้อมูลที่ส่งมาไม่ถูกต้อง" }, 400);
  }
  const address = clientAddress(request);

  if (body.action === "list") {
    if (lists.hit(address)) return json({ message: "โหลดบ่อยเกินไป กรุณารอสักครู่" }, 429);
    const pages = await listWisdomPages();
    if (!pages) return json({ message: "อ่านข้อมูลไม่สำเร็จ" }, 502);
    return json({ pages });
  }

  if (body.action === "save") {
    if (saves.hit(address)) return json({ message: "ส่งบ่อยเกินไป กรุณารอสักครู่" }, 429);
    const input = checkWisdomText(body);
    if (!input.ok) return json({ message: input.message }, 400);
    const saved = await saveWisdomPage(input.text, input.key);
    if (!saved) return json({ message: "บันทึกไม่สำเร็จ" }, 502);
    return json({ ok: true, added: saved.added });
  }

  return json({ message: "ไม่รู้จักคำสั่งนี้" }, 400);
}
