import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-md border border-transparent text-sm font-semibold leading-none whitespace-nowrap transition-[background-color,color,border-color,box-shadow,transform] duration-150 outline-none select-none focus-visible:shadow-focus active:not-aria-[haspopup]:scale-[0.985] disabled:pointer-events-none disabled:border-transparent disabled:bg-grey-200 disabled:text-grey-400 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[18px]",
  {
    variants: {
      variant: {
        default: "bg-red-500 text-white hover:bg-red-600 active:bg-red-700",
        secondary: "bg-navy-900 text-white hover:bg-navy-600 active:bg-navy-700",
        outline:
          "border-grey-300 bg-transparent text-strong hover:bg-navy-50 active:bg-navy-100 aria-expanded:bg-navy-50",
        ghost: "text-strong hover:bg-grey-100 active:bg-grey-200 aria-expanded:bg-grey-100",
        destructive: "bg-red-50 text-red-600 hover:bg-red-100",
        link: "text-sky-700 underline-offset-4 hover:text-navy-900 hover:underline",
      },
      size: {
        default: "h-10 px-[18px]",
        sm: "h-8 px-3 [&_svg:not([class*='size-'])]:size-4",
        lg: "h-12 px-6 text-base",
        xs: "h-6 gap-1 px-2 text-xs [&_svg:not([class*='size-'])]:size-3",
        icon: "size-10",
        "icon-sm": "size-8 [&_svg:not([class*='size-'])]:size-4",
        "icon-xs": "size-6 [&_svg:not([class*='size-'])]:size-3",
        "icon-lg": "size-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
