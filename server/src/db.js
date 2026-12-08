// Conexiunea la MySQL printr-un pool (mysql2/promise)
import mysql from 'mysql2/promise';

export const config = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'twa',
  password: process.env.DB_PASS || 'twa123',
  database: process.env.DB_NAME || 'codru_air',
};

export const pool = mysql.createPool({
  ...config,
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true,
  decimalNumbers: true,
});
