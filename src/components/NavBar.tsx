import Link from "next/link";
import { getAuthSession } from "@/lib/auth";
import Bee from "./Bee";
import Hex from "./Hex";
import SignInLink from "./SignInLink";
import UserAccountNav from "./UserAccountNav";

const NavBar = async () => {
  const user = (await getAuthSession())?.user;
  return (
    <header className="sticky top-0 z-40 bg-ink text-white">
      <a
        href="#main"
        className="absolute left-3 top-1.5 z-10 -translate-y-20 rounded-lg bg-wax px-4 py-2.5 font-semibold text-ink focus:translate-y-0"
      >
        Skip to content
      </a>
      <nav aria-label="Main" className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-3 px-3 sm:px-5">
        <Link href="/" className="flex min-h-11 items-center gap-2.5 rounded-lg">
          <Hex colour="hsl(var(--wax))" className="h-10 w-9">
            <Bee name="hive" className="w-8" />
          </Hex>
          <span className="font-pixel text-[26px] leading-none text-wax">BuzzPoint</span>
        </Link>
        {user ? (
          // only what the menu shows: the session also holds the email address
          <UserAccountNav user={{ name: user.name, username: user.username, image: user.image }} />
        ) : (
          <SignInLink variant="wax">Sign in</SignInLink>
        )}
      </nav>
    </header>
  );
};

export default NavBar;
