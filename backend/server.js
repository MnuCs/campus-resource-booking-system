require('dotenv').config(); //loads variables from the .env file
const express = require('express'); //this is a web framework
const cors = require('cors'); // lets react app call this api
const authRoutes =  require('./src/routes/authRoutes');//these auth endpoints(for log in and rgister)
const app = express(); //creates the appp
app.use(cors({ origin: process.env.CLIENT_URL })); //only allows our frontend to call this api
app.use(express.json()); //parse json requests
app.use('/api/auth', authRoutes); // all auth routes start with /api/auth
const PORT = process.env.PORT || 5000; //use the port from .env
app.listen (PORT, () => console.log(`Your backend server is running on port ${PORT}`)); //this starts the server

