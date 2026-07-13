import styles from "./login/page.module.css";

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.9c1.7-1.57 2.7-3.88 2.7-6.62Z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.9-2.26c-.8.55-1.84.86-3.06.86-2.36 0-4.36-1.6-5.08-3.74H.9v2.33A9 9 0 0 0 9 18Z"
      />
      <path
        fill="#FBBC05"
        d="M3.92 10.68A5.4 5.4 0 0 1 3.64 9c0-.59.1-1.15.28-1.68V4.99H.9A9 9 0 0 0 0 9c0 1.45.35 2.83.9 4.01l3.02-2.33Z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.32 0 2.5.46 3.44 1.34l2.58-2.58C13.46.9 11.43 0 9 0A9 9 0 0 0 .9 4.99l3.02 2.33C4.64 5.18 6.64 3.58 9 3.58Z"
      />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path
        fill="currentColor"
        d="M13.1 9.53c-.02-1.6.72-2.8 2.23-3.66-.85-1.22-2.13-1.9-3.83-2.03-1.6-.12-3.36 1-3.99 1-.66 0-2.19-.94-3.51-.9-2.24.04-4.63 1.83-4.63 5.42 0 1.14.2 2.32.62 3.53.55 1.6 2.55 5.53 4.64 5.46 1.14-.03 1.94-.82 3.42-.82 1.44 0 2.18.82 3.44.82 2.1-.03 3.92-3.6 4.44-5.2-2.82-1.34-2.83-3.95-2.83-3.62ZM10.42 2.62c1.03-1.24 1.87-2.94 1.66-4.62-1.5.1-3.26 1.05-4.28 2.3-.93 1.13-1.83 2.83-1.6 4.45 1.55.12 3.16-.87 4.22-2.13Z"
      />
    </svg>
  );
}

function GithubIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path
        fill="currentColor"
        d="M9 0a9 9 0 0 0-2.85 17.55c.45.08.62-.2.62-.43v-1.68c-2.53.55-3.06-1.08-3.06-1.08-.41-1.05-1.01-1.33-1.01-1.33-.83-.56.06-.55.06-.55.91.06 1.39.94 1.39.94.81 1.39 2.13 1 2.65.76.08-.59.31-1 .56-1.23-2-.23-4.1-1-4.1-4.44 0-.98.35-1.78.93-2.41-.09-.23-.4-1.16.09-2.42 0 0 .76-.24 2.5.92a8.7 8.7 0 0 1 4.55 0c1.74-1.16 2.5-.92 2.5-.92.49 1.26.18 2.19.09 2.42.58.63.93 1.43.93 2.41 0 3.45-2.11 4.21-4.12 4.43.33.28.61.83.61 1.68v2.49c0 .24.16.51.63.43A9 9 0 0 0 9 0Z"
      />
    </svg>
  );
}

/** Decorative — no OAuth providers are wired up yet. */
export function AuthSocialButtons() {
  return (
    <>
      <div className={styles.divider}>
        <span>Or continue with</span>
      </div>
      <div className={styles.socialRow}>
        <button
          type="button"
          className={styles.socialBtn}
          title="Coming soon"
          aria-label="Continue with Google (coming soon)"
        >
          <GoogleIcon />
        </button>
        <button
          type="button"
          className={styles.socialBtn}
          title="Coming soon"
          aria-label="Continue with Apple (coming soon)"
        >
          <AppleIcon />
        </button>
        <button
          type="button"
          className={styles.socialBtn}
          title="Coming soon"
          aria-label="Continue with GitHub (coming soon)"
        >
          <GithubIcon />
        </button>
      </div>
    </>
  );
}
