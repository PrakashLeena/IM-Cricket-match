/** Join class names, skipping falsy values. Safe on server and client. */
export function cn(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}
