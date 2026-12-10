
import { Request, Response, NextFunction } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";

interface AuthPayload extends JwtPayload {
  id: number;
  email: string;
  role: "admin" | "driver";
}

export interface AuthRequest extends Request {
  user?: AuthPayload;
}

// Verify JWT token
export const authenticateToken = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({
      success: false,
      message: "Access denied. Token required.",
    });
    return;
  }

  const token = authHeader.split(" ")[1];
  const secret = process.env.JWT_SECRET;

  if (!secret || !token) {
    res.status(401).json({
      success: false,
      message: "Invalid authentication configuration or token.",
    });
    return;
  }

  try {
    const decoded = jwt.verify(token, secret) as AuthPayload;

    if (
      typeof decoded.id !== "number" ||
      typeof decoded.email !== "string" ||
      !["admin", "driver"].includes(decoded.role)
    ) {
      res.status(401).json({
        success: false,
        message: "Invalid token payload.",
      });
      return;
    }

    req.user = decoded;
    next();
  } catch {
    res.status(401).json({
      success: false,
      message: "Invalid or expired token.",
    });
  }
};

// Role-based authorization
export const authorizeRoles = (...roles: AuthPayload["role"][]) => {
  return (
    req: AuthRequest,
    res: Response,
    next: NextFunction
  ): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: "Forbidden. You do not have permission.",
      });
      return;
    }

    next();
  };
};
