import type { OutputLanguage } from "../data/workspace";

/**
 * Quick actions only ever *propose* a change. Nothing here applies a
 * budget, language, copy or design change silently: the agent shows the
 * proposal (and, for money, a before/after card) and the owner approves
 * before anything takes effect. Approving posts never launches ads.
 */
export type QuickActionId =
  | "continue"
  | "shorter"
  | "tone"
  | "image"
  | "budget"
  | "reel";
export interface QuickAction {
  id: QuickActionId;
  label: string;
  message: string;
}

export function quickActions(
  language: OutputLanguage,
  text: string,
): QuickAction[] {
  const target = language === "Egyptian Arabic" ? "Arabic" : "Egyptian Arabic";
  const continueAction: QuickAction = {
    id: "continue",
    label: "Good, continue",
    message: "Good, continue with the plan as it stands.",
  };
  const shorter: QuickAction = {
    id: "shorter",
    label: "Propose a shorter version",
    message:
      "Please propose a shorter version for my review. Don't replace the current copy until I approve the new one.",
  };
  const tone: QuickAction = {
    id: "tone",
    label:
      target === "Arabic"
        ? "Propose switching to Modern Arabic"
        : "Propose switching to Egyptian Arabic",
    message: `Please propose switching the output language to ${target} and show me what would change first. I know a language change sends affected posts back for my approval.`,
  };
  const image: QuickAction = {
    id: "image",
    label: "Propose a new design",
    message:
      "Please propose a new post design for my review. Don't replace the current design until I approve the new one.",
  };
  const budget: QuickAction = {
    id: "budget",
    label: "Propose a budget change",
    message:
      "Please propose a change to my monthly ceiling (including ads, management, production and tax) on a before/after card. Don't change the budget until I approve it.",
  };
  const reel: QuickAction = {
    id: "reel",
    label: "Price a reel as extra work",
    message:
      "Please price a reel as extra work and show me the price first. Don't start it until I approve the price.",
  };

  if (/budget|ceiling|spend|ميزاني|سقف|الصرف/i.test(text))
    return [budget, continueAction, shorter];
  if (/reel|video|ريل|فيديو/i.test(text)) return [reel, continueAction, shorter];
  if (/visual|image|concept|design|preview|تصميم|صورة/i.test(text))
    return [image, shorter, continueAction];
  if (/caption|copy|words|write|language|كابشن|نص|لغة/i.test(text))
    return [shorter, tone, image, continueAction];
  if (/approv|launch|ads?\b|إعلان|موافقة|اعتماد/i.test(text))
    return [continueAction, budget, reel];
  return [continueAction, shorter, tone];
}
