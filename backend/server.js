require('dotenv').config(); //loads variables from the .env file
const express = require('express'); //this is a web framework
const cors = require('cors'); // lets react app call this api
const authRoutes =  require('./src/routes/authRoutes');//these auth endpoints(for log in and rgister)
const bookingRoutes = require('./src/routes/bookingRoute'); //these booking endpoints
const path = require('path'); //this is used to serve the frontend build
const resourceRoutes = require('./src/routes/resourceRoutes'); //these resource endpoints(for CRUD operations on resources)
const app = express(); //creates the appp
app.use(cors({ origin: process.env.CLIENT_URL })); //only allows our frontend to call this api
app.use(express.json()); //parse json requests
app.use('/api/bookings', bookingRoutes); // all booking routes start with /api/bookings
app.use('/api/auth', authRoutes); // all auth routes start with /api/auth
app.use('/uploads', express.static(path.join(__dirname, 'uploads'))); //serve uploaded images
app.use('/api/resources', resourceRoutes); // all resource routes start with /api/resources
const PORT = process.env.PORT || 5000; //use the port from .env
app.listen (PORT, () => console.log(`Your backend server is running on port ${PORT}`)); //this starts the server

