Create Table Users(
username varchar(20)primary key,
email varchar(40)unique not null,
f_name varchar(15) not null,
m_name varchar(15)  null,
l_name varchar(15) not null,
school varchar(4) not null,
dept varchar(4) not null,
user_role varchar(10) not null default 'User',
password_hash varchar(255) not null,
created_at TIMESTAMP DEFAULT current_timestamp,
constraint chk_role check(user_role in ('Admin', 'User', 'Staff')),
constraint chk_email_format check(email ~* '^[A-Za-z0-9._%+-]+@(students\.)?mnu\.ac\.ke$')
);
 