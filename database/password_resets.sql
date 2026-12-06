CREATE TABLE password_resets (
    reset_id SERIAL PRIMARY KEY,
    user_id VARCHAR(20) NOT NULL REFERENCES users(username) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_reset_expiry CHECK (expires_at > created_at)
);
create index ix_password_reset on password_resets(user_id, expires_at)
where used = FALSE;