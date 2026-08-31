"use client";

/**
 * Minimal toast pub/sub — deliberately dependency-free. Any client
 * component can call toast(...) (e.g. after Sync Now, Disconnect, Delete),
 * and <Toaster /> (mounted once in the dashboard shell) renders it.
 */

export type ToastVariant = "default" | "success" | "danger";
export interface ToastMessage {
  id: string;
  text: string;
  variant: ToastVariant;
}

type Listener = (toasts: ToastMessage[]) => void;

let toasts: ToastMessage[] = [];
const listeners = new Set<Listener>();

function emit() {
  listeners.forEach((listener) => listener(toasts));
}

export function subscribeToasts(listener: Listener): () => void {
  listeners.add(listener);
  listener(toasts);
  return () => listeners.delete(listener);
}

export function toast(text: string, variant: ToastVariant = "default") {
  const id = Math.random().toString(36).slice(2);
  toasts = [...toasts, { id, text, variant }];
  emit();
  setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== id);
    emit();
  }, 4000);
}
