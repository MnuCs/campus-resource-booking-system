
CREATE TABLE Users (
    username VARCHAR(20) PRIMARY KEY,
    email VARCHAR(40) UNIQUE NOT NULL,
    full_name VARCHAR(60) NOT NULL,
    school VARCHAR(4) NULL,
    dept VARCHAR(5) NULL,
    user_role VARCHAR(10) NOT NULL DEFAULT 'User',
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_role
        CHECK (user_role IN ('Admin', 'User', 'Staff')),

    CONSTRAINT chk_email_format
        CHECK (email ~* '^[A-Za-z0-9._%+-]+@(students\.)?mnu\.ac\.ke$'),

    CONSTRAINT chk_school_dept CHECK (
        (school IS NULL AND dept IS NULL)
        OR (school = 'SPAS' AND dept IN ('DEHES', 'DCIT'))
        OR (school = 'SHS' AND dept = 'DNCS')
        OR (school = 'SBEH' AND dept IN ('DBA', 'DPPA', 'DCP'))
    )
);

