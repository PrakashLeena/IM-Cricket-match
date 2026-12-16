"use client";
import { useSyncExternalStore } from "react";

export function Year() {
  const y = useSyncExternalStore(
    () => () => {},
    () => new Date().getFullYear(),
    () => null
  );
  return <>{y ?? ""}</>;
}
