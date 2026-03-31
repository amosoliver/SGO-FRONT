"use client"

import { CheckCircle2, CircleAlert, TriangleAlert } from "lucide-react"
import { createContext, useContext, useMemo, useState } from "react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

type AlertTone = "success" | "error" | "warning" | "info"

interface ConfirmOptions {
  title: string
  description: string
  confirmText?: string
  cancelText?: string
  tone?: AlertTone
}

interface NotifyOptions {
  title: string
  description: string
  confirmText?: string
  tone?: AlertTone
}

interface SweetAlertContextValue {
  confirm: (options: ConfirmOptions) => Promise<boolean>
  notify: (options: NotifyOptions) => Promise<void>
}

const SweetAlertContext = createContext<SweetAlertContextValue | null>(null)

function getToneStyles(tone: AlertTone) {
  switch (tone) {
    case "success":
      return {
        icon: CheckCircle2,
        iconClassName: "text-emerald-500",
        confirmClassName: "",
      }
    case "error":
      return {
        icon: CircleAlert,
        iconClassName: "text-destructive",
        confirmClassName: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
      }
    case "warning":
      return {
        icon: TriangleAlert,
        iconClassName: "text-amber-500",
        confirmClassName: "bg-amber-500 text-white hover:bg-amber-500/90",
      }
    default:
      return {
        icon: CircleAlert,
        iconClassName: "text-primary",
        confirmClassName: "",
      }
  }
}

export function SweetAlertProvider({ children }: { children: React.ReactNode }) {
  const [confirmState, setConfirmState] = useState<(ConfirmOptions & { open: boolean }) | null>(null)
  const [notifyState, setNotifyState] = useState<(NotifyOptions & { open: boolean }) | null>(null)
  const [confirmResolver, setConfirmResolver] = useState<((value: boolean) => void) | null>(null)
  const [notifyResolver, setNotifyResolver] = useState<(() => void) | null>(null)

  const value = useMemo<SweetAlertContextValue>(() => ({
    confirm(options) {
      return new Promise<boolean>((resolve) => {
        setConfirmResolver(() => resolve)
        setConfirmState({ ...options, open: true })
      })
    },
    notify(options) {
      return new Promise<void>((resolve) => {
        setNotifyResolver(() => resolve)
        setNotifyState({ ...options, open: true })
      })
    },
  }), [])

  const confirmTone = getToneStyles(confirmState?.tone ?? "warning")
  const notifyTone = getToneStyles(notifyState?.tone ?? "info")
  const ConfirmIcon = confirmTone.icon
  const NotifyIcon = notifyTone.icon

  function closeConfirm(result: boolean) {
    confirmResolver?.(result)
    setConfirmResolver(null)
    setConfirmState(null)
  }

  function closeNotify() {
    notifyResolver?.()
    setNotifyResolver(null)
    setNotifyState(null)
  }

  return (
    <SweetAlertContext.Provider value={value}>
      {children}

      <AlertDialog open={Boolean(confirmState?.open)} onOpenChange={(open) => !open && closeConfirm(false)}>
        <AlertDialogContent className="max-w-md rounded-[1.5rem] border-0 p-0 shadow-[0_30px_90px_rgba(15,23,42,0.24)]">
          <div className="p-6 sm:p-7">
            <AlertDialogHeader className="items-center text-center">
              <div className="mb-2 flex h-16 w-16 items-center justify-center rounded-full bg-secondary">
                <ConfirmIcon className={`h-8 w-8 ${confirmTone.iconClassName}`} />
              </div>
              <AlertDialogTitle>{confirmState?.title}</AlertDialogTitle>
              <AlertDialogDescription className="leading-6">
                {confirmState?.description}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="mt-6">
              <AlertDialogCancel>{confirmState?.cancelText ?? "Cancelar"}</AlertDialogCancel>
              <AlertDialogAction
                className={confirmTone.confirmClassName}
                onClick={() => closeConfirm(true)}
              >
                {confirmState?.confirmText ?? "Confirmar"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </div>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={Boolean(notifyState?.open)} onOpenChange={(open) => !open && closeNotify()}>
        <DialogContent className="max-w-md rounded-[1.5rem] border-0 p-0 shadow-[0_30px_90px_rgba(15,23,42,0.24)]">
          <div className="p-6 sm:p-7">
            <DialogHeader className="items-center text-center">
              <div className="mb-2 flex h-16 w-16 items-center justify-center rounded-full bg-secondary">
                <NotifyIcon className={`h-8 w-8 ${notifyTone.iconClassName}`} />
              </div>
              <DialogTitle>{notifyState?.title}</DialogTitle>
              <DialogDescription className="leading-6">
                {notifyState?.description}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="mt-6">
              <Button className={notifyTone.confirmClassName} onClick={closeNotify}>
                {notifyState?.confirmText ?? "Fechar"}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </SweetAlertContext.Provider>
  )
}

export function useSweetAlert() {
  const context = useContext(SweetAlertContext)

  if (!context) {
    throw new Error("useSweetAlert deve ser usado dentro de SweetAlertProvider.")
  }

  return context
}
