import type { Metadata } from "next";
import { notFound } from "next/navigation";
import HiveAbout from "@/components/HiveAbout";
import HiveFrame from "@/components/HiveFrame";
import { getHive } from "./getHive";

interface LayoutProps {
  children: React.ReactNode;
  panel: React.ReactNode;
  params: Promise<{ name: string }>;
}

export async function generateMetadata({ params }: LayoutProps): Promise<Metadata> {
  const hive = await getHive((await params).name);
  return hive ? { title: `h/${hive.name}`, description: hive.description } : {};
}

const Layout = async ({ children, panel, params }: LayoutProps) => {
  const hive = await getHive((await params).name);
  if (!hive) notFound();
  return (
    <HiveFrame hive={{ _id: String(hive._id), name: hive.name }} panel={panel} about={<HiveAbout description={hive.description} createdAt={hive.createdAt} />}>
      {children}
    </HiveFrame>
  );
};

export default Layout;
