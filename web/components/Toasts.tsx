"use client";

import { toast } from "@/components/ui/sonner";

type ToastFn = (message: string, kind?: "info" | "error") => void;

const show: ToastFn = (message, kind = "info") => {
  toast(message, kind);
};

/** Shows a toast: `toast("Saved")`, or `toast("Couldn't save", "error")`. Outside a component,
 *  `toast` from components/ui/sonner does the same. `Providers` puts the `<Toaster />` on the page. */
export function useToast(): ToastFn {
  return show;
}
