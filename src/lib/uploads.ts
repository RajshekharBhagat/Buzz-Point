/** Our uploads live at these addresses. The name of the file is its key. */
const UPLOAD = /^https:\/\/(?:utfs\.io|[\w-]+\.ufs\.sh)\/f\/([\w.-]+)$/;

export const uploadKey = (url: unknown) => UPLOAD.exec(String(url))?.[1];

/** A small copy of an uploaded picture, made by our own server: Next.js sends animations in full size. */
export const thumbnail = (url: string) => `/api/picture?url=${encodeURIComponent(url)}`;
