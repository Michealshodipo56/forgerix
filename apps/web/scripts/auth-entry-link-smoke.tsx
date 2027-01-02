import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { AppEntryLink } from "../src/components/landing/AppEntryLink";
import { AuthContext, type AuthContextType } from "../src/lib/auth";

function renderEntry(user: AuthContextType["user"]) {
  return renderToStaticMarkup(
    <AuthContext.Provider value={{
      user,
      session: user ? { user } : null,
      loading: false,
      submitting: false,
      error: null,
      clearError() {},
      setUser() {},
      setProfileAvatar() {},
      async login() {},
      async register() {},
      async logout() {},
      async resetPassword() {},
      async confirmPasswordReset() {},
      async refreshUser() { return user; },
      async updateProfile() { return user!; },
    }}>
      <AppEntryLink href="/register">Get Started</AppEntryLink>
    </AuthContext.Provider>,
  );
}

assert.match(renderEntry(null), /href="\/register"/);
assert.match(renderEntry({ id: "smoke-user", email: "smoke@example.invalid", name: "Smoke Test" }), /href="\/dashboard"/);
process.stdout.write("Landing entry-link smoke test passed.\n");
