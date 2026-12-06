Create table resources(
id_no serial primary key,
name varchar(40) not null,
resource_type varchar(30) not null,
specs jsonb not null default '{}':: jsonb,
constraint chk_resource_type check(resource_type in ('room', 'sports', 'equipments'))
);

