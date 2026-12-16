import { clientIp, json, rateLimit, route } from "@/lib/http";
import { otpVerify } from "@/lib/validation";
import { consumeOtp } from "@/lib/services/otp";
import { signManageToken } from "@/lib/auth";

export const POST = route(async (req: Request) => {
  rateLimit(`verify:${clientIp(req)}`, 20, 10 * 60 * 1000);
  const { email, code } = otpVerify.parse(await req.json());
  await consumeOtp(email, "manage", code);
  return json({ manageToken: await signManageToken(email), email });
});
