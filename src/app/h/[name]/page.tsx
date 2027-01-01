import { notFound } from "next/navigation";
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
  return (await searchParams).view === "map" ? (
    <LiveHiveMap key={hive.name} hiveName={hive.name} />
  ) : (
    <PostFeed key={hive.name} type="hive" hiveName={hive.name} />
  );
};

export default Page;
