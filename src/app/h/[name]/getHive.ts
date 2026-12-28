import { cache } from "react";
import dbConnect from "@/lib/dbConnect";
import HiveModel, { Hive } from "@/models/Hives.model";

/** The hive named in the address, or null. Asked once per request, however many parts need it. */
export const getHive = cache(async (nameInUrl: string) => {
  let name: string;
  try {
    name = decodeURIComponent(nameInUrl);
  } catch {
    return null;
  }
  await dbConnect();
  const hive = await HiveModel.findOne({ name }).select("name description createdAt").lean<Hive>();
  return hive && { _id: String(hive._id), name: hive.name, description: hive.description, createdAt: hive.createdAt };
});
