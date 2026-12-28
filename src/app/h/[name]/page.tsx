import { notFound } from "next/navigation";
import HiveHeader, { HiveView } from "@/components/HiveHeader";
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

  return (
    <>
      <HiveHeader hive={{ _id: hive._id, name: hive.name }} view={view} />
      {view === "map" ? (
        <>
          {/* map goes here */}
          <PostFeed key={hive.name} type="hive" hiveName={hive.name} />
        </>
      ) : (
        <PostFeed key={hive.name} type="hive" hiveName={hive.name} />
      )}
    </>
  );
};

export default Page;
