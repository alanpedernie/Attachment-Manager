import { authedFetch } from "@/lib/authed-fetch";

/**
 * Fetch a private object-storage file using the current user's auth token,
 * convert it to a blob URL, and open it in a new browser tab.
 *
 * Returns true on success, false on network / auth failure so callers can
 * show an error toast.
 *
 * @param apiPath  Full path including /api/storage prefix,
 *                 e.g. "/api/storage/objects/uploads/<uuid>"
 */
export async function openProtectedFile(apiPath: string): Promise<boolean> {
  try {
    const res = await authedFetch(apiPath);
    if (!res.ok) return false;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank");
    // Revoke after 30 s — enough time for the tab to load the content
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
    return true;
  } catch {
    return false;
  }
}
