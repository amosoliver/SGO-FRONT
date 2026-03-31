"use client"

import { useState } from "react"

import { Header } from "@/components/header"
import { Sidebar } from "@/components/sidebar"
import { cn } from "@/lib/utils"

interface AppShellProps {
  title: string
  description?: string
  children: React.ReactNode
  mainClassName?: string
}

export function AppShell({
  title,
  description,
  children,
  mainClassName,
}: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  return (
    <div className="min-h-screen bg-background">
      <Sidebar onCollapsedChange={setSidebarCollapsed} />
      <div
        className={cn(
          "transition-all duration-300",
          "lg:pl-64",
          sidebarCollapsed && "lg:pl-16"
        )}
      >
        <Header title={title} description={description} />
        <main className={cn("p-4 sm:p-6 space-y-6", mainClassName)}>{children}</main>
      </div>
    </div>
  )
}
