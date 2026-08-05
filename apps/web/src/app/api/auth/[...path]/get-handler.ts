import { auth } from "@/lib/auth/server";

// GET requests (e.g. get-session, jwks) are safe to proxy through the
// standard Neon Auth handler — they don't carry an Origin header that
// triggers the trusted-origin check.
const { GET } = auth.handler();
export { GET };
