import Link from "next/link";
import { toast } from "./use-toast";
import { buttonVariants } from "@/components/ui/button";

export const useCustomToast = () => {
  const loginToast = () => {
    const from = encodeURIComponent(window.location.pathname);
    const { dismiss } = toast({
      title: "Sign in first",
      description: "You need an account to do that.",
      variant: "destructive",
      action: (
        <Link href={`/sign-in?from=${from}`} onClick={() => dismiss()} className={buttonVariants()}>
          Sign in
        </Link>
      ),
    });
  };
  return { loginToast };
};
