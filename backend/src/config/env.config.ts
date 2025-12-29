import { config } from 'dotenv';
import { SignOptions } from 'jsonwebtoken';

// Load environment variables
config();

interface Config {
  port: number;
  mongo: {
    uri: string;
  };
  jwt: {
    secret: string;
    expiry: SignOptions['expiresIn'];
  };
  mail: {
    host: string;
    port: number;
    user: string;
    pass: string;
    from: string;
  };
  app: {
    url: string;
  };
}

const envConfig: Config = {
  port: parseInt(process.env.PORT || '5000', 10),
  mongo: {
    uri: process.env.MONGO_URI || '',
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'your-secret-key',
    expiry: (process.env.JWT_EXPIRY || '1d') as SignOptions['expiresIn'],
  },
  mail: {
    host: process.env.MAILTRAP_HOST || '',
    port: parseInt(process.env.MAILTRAP_PORT || '2525', 10),
    user: process.env.MAILTRAP_USER || '',
    pass: process.env.MAILTRAP_PASS || '',
    from: process.env.FROM_EMAIL || 'noreply@expense-system.com',
  },
  app: {
    url: process.env.APP_URL || 'http://localhost:5000/api/v1',
  },
};

export default envConfig;
