import { ApiError, cms } from "./client";

// Serialize cookie rotation across tabs sharing the same browser session.
export async function authOperation<T>(operation: () => Promise<T>): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.locks)
    return await navigator.locks.request("cms-auth", operation);
  return operation();
}

let pending: ReturnType<typeof cms.refresh> | undefined;
export function renew() {
  pending ??= authOperation(() => cms.refresh()).finally(() => {
    pending = undefined;
  });
  return pending;
}

// Older deployments support sign-in but have no refresh route.
export async function restoreSession() {
  try {
    return await renew();
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 401 || (error.status === 404 && error.authEndpoint))
    )
      return null;
    throw error;
  }
}

// Only retry explicit authentication failures. A failed network request
// may already have committed a write on the server.
export async function authorized<T>(
  token: string,
  update: (token: string) => void,
  operation: (token: string) => Promise<T>,
): Promise<T> {
  try {
    return await operation(token);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    const session = await restoreSession();
    if (!session) throw error;
    update(session.accessToken);
    return operation(session.accessToken);
  }
}
