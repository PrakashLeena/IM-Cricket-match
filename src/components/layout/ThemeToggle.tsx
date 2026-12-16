"use client";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { Moon, Sun } from "lucide-react";
import { useColorMode } from "@/app/providers";

export function ThemeToggle() {
  const { mode, toggle } = useColorMode();
  return (
    <IconButton
      label={mode === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      tooltip={mode === "dark" ? "Light mode" : "Dark mode"}
      variant="ghost"
      icon={<Icon icon={mode === "dark" ? Sun : Moon} />}
      onClick={toggle}
    />
  );
}
