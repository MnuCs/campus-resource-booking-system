require('dotenv').config(); 

const express = require('express'); 
const cors = require('cors'); 
const authRoutes =  require('./src/routes/authRoutes');
const bookingRoutes = require('./src/routes/bookingRoute'); 
const path = require('path'); 
const resourceRoutes = require('./src/routes/resourceRoutes'); 
const app = express(); 
const reportRoutes = require('./src/routes/reportRoutes');
const notificationRoutes = require('./src/routes/notificationRoutes');


app.use(cors({ origin: process.env.CLIENT_URL })); 
app.use(express.json()); 
app.use('api/notifications', notificationRoutes);
app.use('api/reports', reportRoutes);
app.use('/api/bookings', bookingRoutes); 
app.use('/api/auth', authRoutes); 
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/api/resources', resourceRoutes); 
const PORT = process.env.PORT || 5000; 
app.listen (PORT, () => console.log(`Your backend server is running on port ${PORT}`)); 

