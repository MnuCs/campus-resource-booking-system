create table bookings(
booking_id serial primary key,
resource_id int references resources(id_no) on delete cascade,
user_id varchar(20) references users(username)on delete cascade,
booking_time timestamptz not null default current_timestamp,
start_time timestamptz not null,
end_time timestamptz not null,
status varchar(20) not null default 'Pending',
constraint chk_booking_time check(end_time > start_time),
constraint chk_booking_status check (status in('Pending', 'Approved', 'Rejected', 'Cancelled'))
);
create index ix_bookings on bookings (resource_id, start_time, end_time);
create index ix_user on bookings (user_id);