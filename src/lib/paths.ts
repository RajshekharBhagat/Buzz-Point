export const hivePath = (name: string) => `/h/${encodeURIComponent(name)}`;
export const postPath = (hive: string, id: string) => `${hivePath(hive)}/post/${id}`;
export const userPath = (username: string) => `/u/${encodeURIComponent(username)}`;

/** Where to go after signing in. Only pages of this site are allowed. */
export const safeReturnPath = (value: string | null | undefined) =>
  value && /^\/(?![/\\])/.test(value) && !value.startsWith("/sign-") ? value : "/";
