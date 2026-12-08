import type { OutputLanguage } from "../data/workspace";

export type QuickActionId = "continue" | "shorter" | "tone" | "image";
export interface QuickAction {
  id: QuickActionId;
  label: string;
  message: string;
}

export function quickActions(language: OutputLanguage, text: string): QuickAction[] {
  const target = language === "Egyptian Arabic" ? "Arabic" : "Egyptian Arabic";
  const tone: QuickAction = {
    id: "tone",
    label:
      target === "Arabic"
        ? "Switch the tone to Modern Arabic"
        : "Switch the tone to Egyptian Arabic",
    message: `Change the output language to ${target}.`,
  };
  const base: QuickAction[] = [
    { id: "continue", label: "Good, continue", message: "Good, continue" },
    { id: "shorter", label: "Make it shorter", message: "Make it shorter" },
    tone,
  ];
  if (/visual|image|concept|design|preview/i.test(text))
    return [base[2], { id: "image", label: "Change the image", message: "Change the image" }, base[0], base[1]];
  if (/caption|copy|words|write|language/i.test(text))
    return [base[1], tone, { id: "image", label: "Change the image", message: "Change the image" }, base[0]];
  return base;
}
