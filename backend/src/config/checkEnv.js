const required = ['DATABASE_URL', 'JWT_SECRET', 'CLIENT_URL']; //settings the app cant run without
const missing =  required.filter((key) => !process.env[key]);
if (missing.length) {
  console.error('Missing .env values: ' + missing.join(', '));
  process.exit(1);
}

if  (process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET must be at least 32 characters');
  process.exit(1);
}