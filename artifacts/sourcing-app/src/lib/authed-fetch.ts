/**
 * authed-fetch.ts
 *
 * Wrapper around `fetch` that automatically attaches the Supabase session
 * Bearer token as an Authorization header.  Use this for any raw fetch call
 * inside pages/components so the API server can authenticate the request.
 *
 * Usage:
 *   import { authedFetch } from "@/lib/authed-fetch";
 *   const res = await authedFetch("/api/agent/apply", { method: "POST", ... });
 */

import { supabase } from "./supabase";

export async function getAuthToken(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

export async function authedFetch(
  input: string,
  init: RequestInit = {},
): Promise<Response> {
  const token = await getAuthToken();
  const headers = new Headers(init.headers);
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  return fetch(input, { ...init, headers });
}
