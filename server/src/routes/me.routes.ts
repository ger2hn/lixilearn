import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import { getOrCreateMe, updateMe } from "../services/me.service";

export const meRouter = Router();

meRouter.use(requireAuth);

meRouter.get("/", async (request, response, next) => {
  try {
    const user = await getOrCreateMe(
      request.authUser!.uid,
      request.authUser!.name ?? null,
    );
    response.status(200).json(user);
  } catch (error) {
    next(error);
  }
});

meRouter.put("/", async (request, response, next) => {
  const body: unknown = request.body;
  if (
    typeof body !== "object" ||
    body === null ||
    !("displayName" in body) ||
    !("consentData" in body) ||
    typeof body.displayName !== "string" ||
    body.displayName.trim().length === 0 ||
    body.displayName.trim().length > 100 ||
    typeof body.consentData !== "boolean"
  ) {
    response.status(400).json({ error: "Invalid request body" });
    return;
  }

  try {
    const user = await updateMe(request.authUser!.uid, {
      displayName: body.displayName.trim(),
      consentData: body.consentData,
    });
    response.status(200).json(user);
  } catch (error) {
    next(error);
  }
});
