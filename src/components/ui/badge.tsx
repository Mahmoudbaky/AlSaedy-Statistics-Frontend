import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

const badgeVariants = cva(
  "group/badge inline-flex w-fit shrink-0 items-center justify-center gap-2 overflow-hidden rounded-sm font-semibold leading-none whitespace-nowrap [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        neutral: "bg-grey-100 text-body",
        navy: "bg-navy-50 text-navy-900",
        warning: "bg-peach-50 text-warning",
        success: "bg-success-bg text-success",
        critical: "bg-red-50 text-red-600",
        info: "bg-sky-50 text-sky-700",
        inverse: "bg-navy-900 text-white",
      },
      size: {
        sm: "h-5 px-2 text-[11px]",
        md: "h-6 px-2.5 text-[13px]",
      },
    },
    defaultVariants: {
      variant: "neutral",
      size: "md",
    },
  }
)

function Badge({
  className,
  variant = "neutral",
  size = "md",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant, size }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
