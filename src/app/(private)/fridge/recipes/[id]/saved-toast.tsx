"use client";

import { useEffect } from "react";
import { useToast } from "@/components/toaster";

// Shows "Recipe saved" once after the form redirects here.
export function SavedToast() {
  const toast = useToast();
  useEffect(() => {
    toast("Recipe saved.", { stamp: "Saved!" });
    window.history.replaceState(null, "", window.location.pathname);
  }, [toast]);
  return null;
}
