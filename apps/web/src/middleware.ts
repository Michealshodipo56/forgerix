import { auth } from "@/lib/auth/server";

export default auth.middleware({
  loginUrl: "/login",
});

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|landing/|auth/|api/auth|api/models|api/v1|health|login|register|forgot-password|reset-password|shared/).+)",
  ],
};
