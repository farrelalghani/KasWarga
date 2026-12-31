import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config.js";

export interface TreasurerClaims {
  sub: string;
  communityId: string;
  email: string;
}

export interface AuthenticatedRequest extends Request {
  treasurer?: TreasurerClaims;
}

export function requireTreasurer(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    res.status(401).json({ detail: "Token bendahara diperlukan." });
    return;
  }
  const token = authHeader.slice(7).trim();
  try {
    const decoded = jwt.verify(token, config.jwtSecret) as TreasurerClaims;
    req.treasurer = decoded;
    next();
  } catch {
    res.status(401).json({ detail: "Token tidak valid atau telah kedaluwarsa." });
  }
}
