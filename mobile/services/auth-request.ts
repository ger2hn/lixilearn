import { strings } from "@/constants/strings";

const AUTH_REQUEST_TIMEOUT_MS = 20_000;
const TIMEOUT_MESSAGE = strings.errors.authTimeout;

function getErrorCode(error: unknown): string | undefined {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
  ) {
    return error.code;
  }
  return undefined;
}

export function getAuthRequestErrorMessage(error: unknown): string {
  const code = getErrorCode(error);
  const message = error instanceof Error ? error.message : "";

  if (
    code === "auth/network-request-failed" ||
    /network request failed|failed to fetch|network error/i.test(message)
  ) {
    return strings.errors.authNetwork;
  }
  if (message === TIMEOUT_MESSAGE) {
    return TIMEOUT_MESSAGE;
  }
  if (code === "auth/invalid-email") return strings.errors.authInvalidEmail;
  if (code === "auth/email-already-in-use") return strings.errors.authEmailInUse;
  if (code === "auth/weak-password") return strings.errors.authWeakPassword;
  if (["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found"].includes(code ?? "")) {
    return strings.errors.authWrongCredentials;
  }
  if (code?.startsWith("auth/")) return strings.errors.authDefault;
  return message || strings.errors.authDefault;
}

export async function withAuthRequestTimeout<T>(
  operation: () => Promise<T>,
): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  try {
    return await Promise.race([
      operation(),
      new Promise<never>((_, reject) => {
        timeoutId = setTimeout(
          () => reject(new Error(TIMEOUT_MESSAGE)),
          AUTH_REQUEST_TIMEOUT_MS,
        );
      }),
    ]);
  } catch (error) {
    throw new Error(getAuthRequestErrorMessage(error));
  } finally {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  }
}
