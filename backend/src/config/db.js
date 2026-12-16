require('dotenv').config({ quiet: true }); //loads the .env variables
const { Pool } = require('pg'); //postgres db connection pool
const  pool = new Pool({ // create the pool
  connectionString: process.env.DATABASE_URL, //connection string from .env 
}); 

module.exports = pool; //shares this pool with other files
