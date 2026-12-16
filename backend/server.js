require('dotenv').config({ quiet: true });
require('./src/config/checkEnv');

const  { notFound, errorHandler } = require('./src/middleware/errorHandler');
const express = require('express'); 
const cors = require('cors'); 
const helmet = require('helmet');
const authRoutes =  require('./src/routes/authRoutes');
const bookingRoutes = require('./src/routes/bookingRoute'); 
const path = require('path'); 
const { globalLimiter } = require('./src/middleware/rateLimiters');
const resourceRoutes = require('./src/routes/resourceRoutes'); 
const reportRoutes = require('./src/routes/reportRoutes');
const notificationRoutes = require('./src/routes/notificationRoutes');
const app = express(); 

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: process.env.CLIENT_URL })); 
app.use(express.json({ limit: '10kb' })); //must come back to check here line 18 & 19
app.use('/api', globalLimiter);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/bookings', bookingRoutes); 
app.use('/api/auth', authRoutes); 
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/api/resources', resourceRoutes); 
app.use(notFound);
app.use(errorHandler)
const PORT = process.env.PORT || 5000;
if (require.main === module) {                   // only listen when run directly, not under tests
  app.listen(PORT, () => console.log(`Your backend server is running on port ${PORT}`));
}
module.exports = app;                            // tests import the app
