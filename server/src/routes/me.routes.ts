import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import { getOrCreateMe, updateMe, updateOnboarding } from "../services/me.service";
import { onboardingSchema } from "../services/me-schema";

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

meRouter.put("/onboarding", async (request, response, next) => {
  const parsed = onboardingSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: "Invalid onboarding data" });
    return;
  }
  try {
    const user = await updateOnboarding(request.authUser!.uid, parsed.data);
    response.status(200).json(user);
  } catch (error) {
    next(error);
  }
});
