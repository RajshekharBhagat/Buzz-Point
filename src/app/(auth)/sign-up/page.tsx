import MaxWidthWrapper from "@/components/MaxWidthWrapper";
import SignIn from "@/components/SignIn";
import { buttonVariants } from "@/components/ui/button";
import Link from "next/link";

// Google creates the account on first sign-in, so both pages share one form.
export default function Page() {
  return (
    <div className="absolute inset-0">
      <MaxWidthWrapper className="flex flex-col items-center justify-center">
        <Link href="/" className={buttonVariants({ variant: "ghost" })}>Home</Link>
        <SignIn mode="sign-up" />
      </MaxWidthWrapper>
    </div>
  );
}
