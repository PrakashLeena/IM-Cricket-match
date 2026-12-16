import { json, route } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";

export const GET = route(async (req: Request) => {
  const user = await requireAdmin(req);
  return json({ admin: true, email: user.email, name: user.name, assistant: Boolean(process.env.GEMINI_API_KEY) });
});
