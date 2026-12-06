CREATE TABLE notifications (
    notification_id SERIAL PRIMARY KEY,
    user_id VARCHAR(20) NOT NULL REFERENCES users(username) ON DELETE CASCADE,
    booking_id INT REFERENCES bookings(booking_id) ON DELETE CASCADE,
    message_type VARCHAR(30) NOT NULL,
    title VARCHAR(100) NOT NULL,
    message_content TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_message_type CHECK (
        message_type IN ('booking_approved', 'booking_rejected', 'booking_cancelled', 'booking_reminder', 'system')
    )
);
create index ix_notifications_is_read on notifications (user_id, is_read, created_at desc);