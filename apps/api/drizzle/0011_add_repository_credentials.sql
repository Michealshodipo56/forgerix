-- Token ciphertext is independent from AI provider settings and is never exported.
CREATE TABLE IF NOT EXISTS repository_credentials (
  user_id text NOT NULL,
  provider varchar(16) NOT NULL CHECK (provider IN ('github', 'gitlab')),
  ciphertext text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, provider)
);
