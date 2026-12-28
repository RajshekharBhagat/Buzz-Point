import type { Metadata } from "next";
import { notFound } from "next/navigation";
import UserHeader from "@/components/UserHeader";
import { getUser } from "./getUser";

interface LayoutProps {
  children: React.ReactNode;
  params: Promise<{ username: string }>;
}

export async function generateMetadata({ params }: LayoutProps): Promise<Metadata> {
  const user = await getUser((await params).username);
  return user ? { title: user.name } : {};
}

const Layout = async ({ children, params }: LayoutProps) => {
  const user = await getUser((await params).username);
  if (!user) notFound();
  return (
    <div className="mx-auto max-w-[820px] px-3 py-6 sm:px-5 sm:py-8">
      <UserHeader user={user} />
      <div className="mt-6">{children}</div>
    </div>
  );
};

export default Layout;
