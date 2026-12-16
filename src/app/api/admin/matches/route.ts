import { json, route } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { createMatch } from "@/lib/services/matches";
import { matchCreate } from "@/lib/validation";

export const POST = route(async (req: Request) => {
  await requireAdmin(req);
  const input = matchCreate.parse(await req.json());
  return json({ match: await createMatch(input) }, { status: 201 });
});
