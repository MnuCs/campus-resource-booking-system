require('dotenv').config({ path: require('path').join(__dirname, '../.env.test'), quiet: true }); // load test settings first
process.env.NODE_ENV = 'test';
if (!/\/[^/?]*test[^/?]*(\?.*)?$/i.test(process.env.DATABASE_URL || '')) {          // safety: never run on a real database
  throw new Error('Tests must use a database whose name contains "test"');
}