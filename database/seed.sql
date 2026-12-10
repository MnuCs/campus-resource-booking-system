BEGIN;
-- =====================================================
-- CRBS (Campus Resource Booking System)
-- Sample Seed Data
-- Purpose: Insert sample records for database testing
-- =====================================================

-- Connect to the testing database before running this file.
-- Database: crbs_seed_test
-- =====================================================
-- 1. SAMPLE USERS
-- =====================================================

INSERT INTO users (
    username,
    email,
    f_name,
    m_name,
    l_name,
    school,
    dept,
    user_role,
    password_hash
)
VALUES
(
    'admin01',
    'admin01@mnu.ac.ke',
    'Amina',
    NULL,
    'Hassan',
    'SPAS',
    'CIT',
    'Admin',
    '$2b$10$J6uJe5XpbPq1ia9HyS3k6.cuV1QpBQ5p60b2gjKjDgTqtCZQD5rJW'
),
(
    'staff01',
    'staff01@mnu.ac.ke',
    'John',
    NULL,
    'Karua',
    'SPAS',
    'CIT',
    'Staff',
    '$2b$10$J6uJe5XpbPq1ia9HyS3k6.cuV1QpBQ5p60b2gjKjDgTqtCZQD5rJW'
),
(
    'student01',
    '2223.2025@students.mnu.ac.ke',
    'Faith',
    NULL,
    'Junior',
    'SPAS',
    'CIT',
    'User',
    '$2b$10$J6uJe5XpbPq1ia9HyS3k6.cuV1QpBQ5p60b2gjKjDgTqtCZQD5rJW'
);
-- =====================================================
-- 2. SAMPLE RESOURCES
-- =====================================================

INSERT INTO resources (
    resource_name,
    resource_type,
    resource_description,
    resource_location,
    resource_capacity,
    resource_status,
    vehicle_type,
    specs
)
VALUES
(
    'Lecture Room 1',
    'room',
    'A lecture room for classes and group discussions.',
    'Main Academic Block',
    40,
    'Available',
    NULL,
    '{"projector": true, "whiteboard": true}'
),
(
    'Computer Lab 1',
    'room',
    'A computer laboratory for practical sessions.',
    'ICT Block',
    30,
    'Available',
    NULL,
    '{"computers": 30, "internet": true}'
),
(
    'Football Field',
    'sports',
    'An outdoor football field for sports activities.',
    'Sports Grounds',
    22,
    'Available',
    NULL,
    '{"surface": "grass"}'
),
(
    'University Van',
    'vehicle',
    'A university van for official transport.',
    'Transport Department',
    14,
    'Available',
    'Minibus',
    '{"air_conditioning": true}'
);
-- =====================================================
-- 3. SAMPLE BOOKINGS
-- =====================================================

INSERT INTO bookings (
    resource_id,
    user_id,
    start_time,
    end_time,
    booking_status,
    purpose
)
VALUES
(
    (SELECT id_no FROM resources WHERE resource_name = 'Lecture Room 1'),
    'student01',
    '2027-01-15 09:00:00+03',
    '2027-01-15 11:00:00+03',
    'Pending',
    'Study group meeting'
),
(
    (SELECT id_no FROM resources WHERE resource_name = 'Computer Lab 1'),
    'staff01',
    '2027-01-16 10:00:00+03',
    '2027-01-16 12:00:00+03',
    'Approved',
    'Computer practical session'
),
(
    (SELECT id_no FROM resources WHERE resource_name = 'Football Field'),
    'student01',
    '2027-01-17 14:00:00+03',
    '2027-01-17 16:00:00+03',
    'Pending',
    'Football practice'
);
-- =====================================================
-- 4. SAMPLE NOTIFICATIONS
-- =====================================================

INSERT INTO notifications (
    user_id,
    booking_id,
    message_type,
    title,
    message_content,
    is_read
)
VALUES
(
    'student01',
    (SELECT booking_id FROM bookings WHERE purpose = 'Study group meeting'),
    'booking_reminder',
    'Booking Request Received',
    'Your request for Lecture Room 1 has been received.',
    FALSE
),
(
    'staff01',
    (SELECT booking_id FROM bookings WHERE purpose = 'Computer practical session'),
    'booking_approved',
    'Booking Approved',
    'Your Computer Lab 1 booking has been approved.',
    FALSE
),
(
    'student01',
    (SELECT booking_id FROM bookings WHERE purpose = 'Football practice'),
    'system',
    'Booking Update',
    'Your Football Field booking request is pending approval.',
    FALSE
);
COMMIT;