import 'reflect-metadata';
import { config } from 'dotenv';
config();

import cors from 'cors';
import compression from 'compression';
import express, { json, urlencoded } from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';

import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { ApiResponseInterceptor } from './common/interceptors/api-response.interceptor';
import { errorHandler } from './common/middleware/error-handler.middleware';

async function bootstrap() {
  const server = express();

  server.use(helmet());
  server.use(
    cors({
      origin: ['http://localhost:4200', 'http://localhost:3000'],
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    })
  );
  server.use(json());
  server.use(urlencoded({ extended: true }));
  server.use(compression());
  server.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 20000,
    })
  );

  const app = await NestFactory.create(AppModule, new ExpressAdapter(server), {
    cors: false,
    bodyParser: false,
  });

  app.setGlobalPrefix('api/v1');

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: false,
      forbidNonWhitelisted: false,
    })
  );

  app.useGlobalInterceptors(new ApiResponseInterceptor());
  app.useGlobalFilters(new AllExceptionsFilter());

  await app.init();

  // server.use('/api/v1', routes); // Commented out - NestJS handles routing
  server.use(errorHandler);

  const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
  server.listen(port);
}

bootstrap();
