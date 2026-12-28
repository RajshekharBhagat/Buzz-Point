import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth";

const Layout = async ({ children }: { children: React.ReactNode }) => {
  if ((await getAuthSession())?.user) redirect("/");
  return (
    <div className="mx-auto w-full max-w-[464px] px-3 py-8 sm:py-14">
      <div className="overflow-hidden rounded-lg">{children}</div>
    </div>
  );
};

export default Layout;
