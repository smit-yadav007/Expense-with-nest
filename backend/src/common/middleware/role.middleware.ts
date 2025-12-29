import { Request, Response, NextFunction } from "express";
import HttpException from "../exceptions/http.exception";

export const allowRoles = (...roles: string[]) => {
  return (
    req: Request & { user?: { id: string; email: string; role: string } },
    res: Response,
    next: NextFunction,
  ) => {
    if (!req.user) {
      throw new HttpException(401, "Authentication required");
    }

    if (!roles.includes(req.user.role)) {
      throw new HttpException(403, "Insufficient permissions");
    }

    next();
  };
};
