import { createNeonAuth } from "@neondatabase/auth/next/server";

export const auth = createNeonAuth({
  baseUrl: process.env.NEON_AUTH_BASE_URL!,
  cookies: {
    secret: process.env.NEON_AUTH_COOKIE_SECRET!,
    sessionDataTtl: 30,
    // "lax" is required for OAuth social login. The default "strict" blocks
    // session cookies from being sent during cross-site redirect chains
    // (e.g. Google → Neon Auth → back to Vercel), which causes the session
    // verifier exchange to fail and the user to be kicked back to /login.
    sameSite: "lax" as const,
  },
});
