import mongoose from "mongoose";

let connecting: Promise<unknown> | null = null;

/**
 * Connects once per server and shares that connection. Requests that arrive
 * while it is being made wait for the same one. A failure is thrown at once:
 * otherwise every query would wait ten seconds for a connection that never comes.
 */
export default async function dbConnect() {
  if (mongoose.connection.readyState === mongoose.ConnectionStates.connected) return;
  connecting ??= mongoose
    .connect(process.env.MONGODB_URI ?? "", { serverSelectionTimeoutMS: 8_000 })
    .finally(() => {
      connecting = null;
    });
  await connecting;
}
