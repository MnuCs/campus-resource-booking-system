Create table resources(
id_no serial primary key,
resource_name varchar(40) not null,
resource_type varchar(30) not null,
resource_description varchar(255) not null,
resource_location varchar(50) not null,
resource_capacity int not null,
resource_status varchar(20) not null default 'Available',
resource_image varchar(255) null,
vehicle_type varchar(20) null,
specs jsonb not null default '{}':: jsonb,
constraint chk_resource_type check(resource_type in ('room', 'sports', 'equipments', 'vehicle')),
constraint chk_resource_status check(resource_status in ('Available', 'Unavailable', 'Reserved', 'Under Maintenance')),
constraint chk_resource_capacity check(resource_capacity > 0)
);

