/** Our uploads live at these addresses. The name of the file is its key. */
const UPLOAD = /^https:\/\/(?:utfs\.io|[\w-]+\.ufs\.sh)\/f\/([\w.-]+)$/;

export const uploadKey = (url: unknown) => UPLOAD.exec(String(url))?.[1];

/** A small copy of an uploaded picture, made by Next.js. */
export const thumbnail = (url: string) => `/_next/image?url=${encodeURIComponent(url)}&w=256&q=75`;
