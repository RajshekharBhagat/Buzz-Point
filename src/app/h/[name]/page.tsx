import { notFound } from "next/navigation";
import HiveHeader, { HiveView } from "@/components/HiveHeader";
import LiveHiveMap from "@/components/hive/LiveHiveMap";
import PostFeed from "@/components/PostFeed";
import { getHive } from "./getHive";

interface PageProps {
  params: Promise<{ name: string }>;
  searchParams: Promise<{ view?: string | string[] }>;
}

const Page = async ({ params, searchParams }: PageProps) => {
  const hive = await getHive((await params).name);
  if (!hive) notFound();
  const view: HiveView = (await searchParams).view === "map" ? "map" : "list";

  const header = <HiveHeader hive={{ _id: hive._id, name: hive.name }} view={view} />;
  if (view === "map") {
    return (
      <div className="flex h-full flex-col">
        {header}
        <div className="min-h-0 flex-1">
          <LiveHiveMap key={hive.name} hiveName={hive.name} />
        </div>
      </div>
    );
  }
  return (
    <>
      {header}
      <PostFeed key={hive.name} type="hive" hiveName={hive.name} />
    </>
  );
};

export default Page;
