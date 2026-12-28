"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { VariantProps } from "class-variance-authority";
import { buttonVariants } from "./ui/button";

type SignInLinkProps = VariantProps<typeof buttonVariants> & { className?: string; children: React.ReactNode };

/** Opens the sign-in window and remembers the page to come back to. */
const SignInLink = ({ children, variant, size, className }: SignInLinkProps) => {
  const pathname = usePathname();
  return (
    <Link
      href={pathname.startsWith("/sign-") ? "/sign-in" : `/sign-in?from=${encodeURIComponent(pathname)}`}
      scroll={false}
      className={buttonVariants({ variant, size, className })}
    >
      {children}
    </Link>
  );
};

export default SignInLink;
