Create Table Users(
username varchar(20)primary key,
email varchar(40)unique not null,
f_name varchar(15) not null,
m_name varchar(15) not null,
l_name varchar(15) not null,
school varchar(4) not null,
dept varchar(4) not null,
password_hash varchar(255) not null,
created_at TIMESTAMP DEFAULT current_timestamp,
CONSTRAINT chk_email_format CHECK (email ~* '^[0-9]{4}\.[0-9]{4}@student\.mnu\.ac\.ke$')
);
 