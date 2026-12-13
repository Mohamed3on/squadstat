"use client";

import * as React from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import { cn } from "@/lib/utils";

const Tabs = TabsPrimitive.Root;

const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn(
      "flex h-9 sm:h-10 w-fit max-w-full items-center rounded-lg bg-elevated p-1 text-text-muted overflow-x-auto [scrollbar-width:none]",
      className,
    )}
    {...props}
  />
));
TabsList.displayName = TabsPrimitive.List.displayName;

/** Radix focuses a trigger from script on mousedown, and iOS Safari matches
 *  :focus-visible on script focus, so a tapped tab wore the keyboard ring. A
 *  trigger focused by a pointer is flagged `data-pointer` and drops the ring;
 *  any key press or blur clears the flag. */
const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, onPointerDown, onKeyDown, onBlur, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    onPointerDown={(e) => {
      e.currentTarget.dataset.pointer = "";
      onPointerDown?.(e);
    }}
    onKeyDown={(e) => {
      delete e.currentTarget.dataset.pointer;
      onKeyDown?.(e);
    }}
    onBlur={(e) => {
      delete e.currentTarget.dataset.pointer;
      onBlur?.(e);
    }}
    className={cn(
      "inline-flex items-center justify-center whitespace-nowrap rounded-md px-3 py-1.5 text-xs sm:text-sm font-medium ring-offset-background transition-[color,background-color] duration-150 cursor-pointer hover:text-text-secondary hover:bg-card/50 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 data-[pointer]:focus-visible:outline-none data-[pointer]:focus-visible:ring-0 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-card data-[state=active]:text-text-primary data-[state=active]:shadow-sm",
      className,
    )}
    {...props}
  />
));
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      "mt-4 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      className,
    )}
    {...props}
  />
));
TabsContent.displayName = TabsPrimitive.Content.displayName;

export { Tabs, TabsList, TabsTrigger, TabsContent };
