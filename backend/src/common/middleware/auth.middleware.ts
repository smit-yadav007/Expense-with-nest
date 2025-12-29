import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import HttpException from "../exceptions/http.exception";
import envConfig from "../../config/env.config";

export const authMiddleware = async (
  req: Request & { user?: { id: string; email: string; role: string } },
  res: Response,
  next: NextFunction,
) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new HttpException(401, "Invalid or expired token");
    }

    const token = authHeader.substring(7); // Remove "Bearer " prefix

    const decoded = jwt.verify(token, envConfig.jwt.secret) as {
      id: string;
      email: string;
      role: string;
    };

    req.user = decoded;
    next();
  } catch (error) {
    throw new HttpException(401, "Invalid or expired token");
  }
};
