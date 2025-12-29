import { NextFunction, Request, Response } from "express";
import Logger from "../utils/logger.util";

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  _next: NextFunction
) => {
  Logger.error(err.message || "Unknown error");

  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal server error",
    error: err.errors || null,
  });
};
