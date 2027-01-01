import dbConnect from "@/lib/dbConnect";
import { getOrCreateViewer, getViewer, Viewer } from "@/lib/guest";
import { changePost, logEvent } from "@/lib/hive/activity";
import { WEIGHT } from "@/lib/hive/heat";
import { loadMapPosts } from "@/lib/hive/mapPosts";
import { loadWorld } from "@/lib/hive/world";
import { guestMayArrive, isFirstVisit, moveCounts } from "@/lib/limits";
import { getAllBees, getBees, hasPresence, moveToCell, stayOnCell } from "@/lib/live";
import { readJson } from "@/lib/readJson";
import { objectId } from "@/lib/validators/id";
import HiveModel from "@/models/Hives.model";
import PostModel from "@/models/Post.model";
import { Types } from "mongoose";
import { z } from "zod";
import type { MapUpdate, MapView } from "../../../../../types/hive-map";

const PRIVATE = { headers: { "Cache-Control": "private, no-store" } };
const refuse = (status: number, message: string) => Response.json({ success: false, message }, { status });

async function loadMap(hiveId: string, viewer: Viewer): Promise<MapUpdate> {
  const [posts, people] = await Promise.all([loadMapPosts(hiveId, viewer.id), getBees(hiveId)]);
  return { now: Date.now(), posts, ...people };
}

/** The whole map, for anyone. A new visitor becomes a guest here. Without a name: the map of the hives. */
export async function GET(req: Request) {
  const hiveName = new URL(req.url).searchParams.get("hiveName");
  if (hiveName !== null && (!hiveName || hiveName.length > 100)) return refuse(422, "Hive name is required");
  try {
    await dbConnect();
    if (hiveName === null) {
      const viewer = await getOrCreateViewer();
      const [world, people] = await Promise.all([loadWorld(viewer.id), getAllBees()]);
      const data: MapView = { now: Date.now(), ...world, ...people, hive: null, me: { ...viewer, post: null } };
      return Response.json({ success: true, data }, PRIVATE);
    }
    const hive = await HiveModel.findOne({ name: hiveName }).select("name").lean<{ _id: Types.ObjectId; name: string }>();
    if (!hive) return refuse(404, "Hive not found.");
    const viewer = await getOrCreateViewer();
    const map = await loadMap(String(hive._id), viewer);
    const data: MapView = {
      ...map,
      hive: { _id: String(hive._id), name: hive.name },
      me: { ...viewer, post: map.bees.find((bee) => bee.id === viewer.id)?.post ?? null },
    };
    return Response.json({ success: true, data }, PRIVATE);
  } catch (error) {
    console.error("Failed to load the map: ", error);
    return refuse(500, "Something went wrong.");
  }
}

// one spelling per id, because ids are compared and counted
const schema = z.object({ hiveId: objectId.toLowerCase(), post: objectId.toLowerCase().nullable() });

/** Writes a move to the log. Opening a post also warms it a little, once per person. */
async function recordMove(req: Request, viewer: Viewer, hiveId: string, post: string, at: Date) {
  const first = await isFirstVisit(req, viewer, post);
  if (first) await changePost(post, { warm: { weight: WEIGHT.move, at: at.getTime() } });
  await logEvent({ hive: hiveId, kind: "move", actor: viewer.id, post, at, ...(!first && { again: true }) });
}

// "I'm here, on this cell. What's new?" An open map asks this every five seconds.
export async function POST(req: Request) {
  const viewer = await getViewer();
  if (!viewer) return refuse(401, "Open the hive first.");
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return refuse(422, "Invalid Input");
  const { hiveId, post } = parsed.data;
  try {
    await dbConnect();
    if (!(await stayOnCell(viewer, hiveId, post))) {
      const [known, exists] = await Promise.all([
        hasPresence(viewer, hiveId),
        post ? PostModel.exists({ _id: post, hive: hiveId }) : HiveModel.exists({ _id: hiveId }),
      ]);
      if (!exists) return refuse(404, post ? "That post is not in this hive." : "Hive not found.");
      if (!known && viewer.guest && !(await guestMayArrive(req))) {
        return refuse(429, "Too many visitors from your network. Please try again later.");
      }
      const moves = await moveToCell(viewer, hiveId, post);
      if (moves.length && (await moveCounts(viewer))) {
        for (const move of moves) {
          const at = new Date(move.at);
          if (move.post) await recordMove(req, viewer, hiveId, move.post, at);
          else await logEvent({ hive: hiveId, kind: "move", actor: viewer.id, at });
        }
      }
    }
    const data = await loadMap(hiveId, viewer);
    return Response.json({ success: true, data }, PRIVATE);
  } catch (error) {
    console.error("Failed to update the map: ", error);
    return refuse(500, "Something went wrong.");
  }
}
