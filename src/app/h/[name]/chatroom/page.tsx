import type { Metadata } from "next";
import { notFound } from "next/navigation";
import HiveChatroom from "@/components/HiveChatRoom";
import { getHive } from "../getHive";

interface PageProps {
  params: Promise<{ name: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const hive = await getHive((await params).name);
  return hive ? { title: `Chat in h/${hive.name}` } : {};
}

const Page = async ({ params }: PageProps) => {
  const hive = await getHive((await params).name);
  if (!hive) notFound();
  return (
    <>
      <HiveChatroom hive={{ _id: hive._id, name: hive.name }} />
    </>
  );
};

export default Page;
