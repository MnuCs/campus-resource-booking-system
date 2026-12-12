# CRBS Database



## Overview

This directory contains the SQL files used to create and populate the Campus Resource Booking System (CRBS) database.



## Database Files



- `users.sql` - Creates the users table.

- `resources.sql` - Creates the resources table.

- `bookings.sql` - Creates the bookings table.

- `notifications.sql` - Creates the notifications table.

- `password_resets.sql` - Creates the password resets table.

- `seed.sql` - Inserts sample data for database testing.



## Seed Data



The `seed.sql` file contains sample records for users, resources, bookings, and notifications.



Run this script only on a test or development database.



## Development Test Account



The following password is for development and testing purposes only.



- **Test password:** `CRBS-Dev-2026!`

- **Usage:** Development and local testing only.

- **Security:** Do not use this password in production.



The password stored in the database is hashed. Never store plain-text passwords in the SQL seed file.



## Important



The seed script clears existing records from the specified tables before inserting fresh sample data. Always use a test or seed database when running it.