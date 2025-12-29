import { DataSource } from 'typeorm';
import { join } from 'path';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.POSTGRES_HOST || 'localhost',
  port: process.env.POSTGRES_PORT ? parseInt(process.env.POSTGRES_PORT, 10) : 5432,
  username: process.env.POSTGRES_USER || 'postgres',
  password: process.env.POSTGRES_PASSWORD || 'smit@123',
  database: process.env.POSTGRES_DB || 'expense_approval_system',
  synchronize: false,
  entities: [join(__dirname, 'entities', '**', '*.{ts,js}')],
  migrations: [join(__dirname, 'migrations', '*.{ts,js}')],
});
