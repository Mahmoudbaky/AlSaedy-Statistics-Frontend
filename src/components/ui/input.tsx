import * as React from "react"
import { cn } from "cn"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-10 w-full min-w-0 rounded-md border border-grey-300 bg-white px-3 text-sm text-strong shadow-field transition-[border-color,box-shadow] outline-none placeholder:text-grey-400 focus-visible:border-sky-500 focus-visible:shadow-focus disabled:cursor-not-allowed disabled:bg-grey-100 aria-invalid:border-red-500",
        className
      )}
      {...props}
    />
  )
}

export { Input }
