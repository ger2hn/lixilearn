const AUTH_REQUEST_TIMEOUT_MS = 20_000;
const TIMEOUT_MESSAGE =
  "Máy chủ chưa phản hồi. Kiểm tra kết nối mạng và địa chỉ API rồi thử lại.";
const NETWORK_MESSAGE =
  "Không thể kết nối. Kiểm tra Wi-Fi, cấu hình Firebase và địa chỉ API rồi thử lại.";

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
    return NETWORK_MESSAGE;
  }
  if (message === TIMEOUT_MESSAGE) {
    return TIMEOUT_MESSAGE;
  }
  return message || "Không thể hoàn tất yêu cầu. Hãy thử lại.";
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
