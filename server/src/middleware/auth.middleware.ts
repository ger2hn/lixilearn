import type { NextFunction, Request, Response } from "express";
import { auth } from "../firebase";

export async function requireAuth(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  const authorization = request.header("authorization");
  const match = authorization?.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    response.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const decodedToken = await auth.verifyIdToken(match[1]);
    request.authUser = decodedToken;
    next();
  } catch {
    response.status(401).json({ error: "Unauthorized" });
  }
}
