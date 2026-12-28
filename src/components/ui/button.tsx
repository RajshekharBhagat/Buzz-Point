import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-semibold transition-colors disabled:cursor-not-allowed disabled:border-transparent disabled:bg-border disabled:text-soft [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-hot text-white enabled:hover:bg-ink [a&]:hover:bg-ink",
        destructive:
          "bg-destructive text-white enabled:hover:bg-ink",
        outline:
          "border-2 border-ink text-ink enabled:hover:bg-ink enabled:hover:text-white [a&]:hover:bg-ink [a&]:hover:text-white",
        secondary:
          "bg-ink text-white enabled:hover:bg-soft [a&]:hover:bg-soft",
        wax: "bg-wax text-ink enabled:hover:bg-white [a&]:hover:bg-white",
        ghost: "text-ink hover:bg-tint",
        link: "text-ink underline underline-offset-4 decoration-2",
      },
      size: {
        default: "h-11 px-4",
        sm: "h-11 px-3 text-[15px]",
        lg: "h-12 px-6 text-lg",
        icon: "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  isLoading?: boolean;
  loadingText?: string;
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      children,
      isLoading,
      loadingText,
      variant,
      size,
      asChild = false,
      ...props
    },
    ref
  ) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      >
        {isLoading ? <Loader2 className="animate-spin" aria-hidden /> : null}
        {isLoading && loadingText ? loadingText : children}
      </Comp>
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
