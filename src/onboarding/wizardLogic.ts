// Шага «модель» здесь СОЗНАТЕЛЬНО нет: до главного экрана нельзя дойти,
// не пройдя легаси-поток первого запуска (`accessibility` -> `model` в App.tsx),
// который модель уже спрашивает. Визард — его дополнение (язык, хоткей, проба,
// пост-обработка), а не второй опрос про то же самое.
export type StepId = "language" | "hotkey" | "tryout" | "enhance";

export const STEPS: readonly StepId[] = [
  "language",
  "hotkey",
  "tryout",
  "enhance",
] as const;

export interface WizardState {
  language: string | null;
  hotkey: string | null;
  tried: boolean;
}

export const emptyState: WizardState = {
  language: null,
  hotkey: null,
  tried: false,
};

export function isOptional(step: StepId): boolean {
  return step === "tryout" || step === "enhance";
}

export function canProceed(step: StepId, s: WizardState): boolean {
  if (isOptional(step)) {
    return true;
  }
  switch (step) {
    case "language":
      return Boolean(s.language && s.language.trim().length > 0);
    case "hotkey":
      return Boolean(s.hotkey && s.hotkey.trim().length > 0);
    default:
      return true;
  }
}

export function nextStep(step: StepId): StepId | null {
  const idx = STEPS.indexOf(step);
  if (idx < 0 || idx >= STEPS.length - 1) {
    return null;
  }
  return STEPS[idx + 1];
}

export function prevStep(step: StepId): StepId | null {
  const idx = STEPS.indexOf(step);
  if (idx <= 0) {
    return null;
  }
  return STEPS[idx - 1];
}

export function progress(step: StepId): number {
  const idx = STEPS.indexOf(step);
  if (idx < 0) {
    return 0;
  }
  return (idx + 1) / STEPS.length;
}

export const ONBOARDING_KEY = "echo.onboarding.completed.v1";

export function isOnboardingDone(storage: Pick<Storage, "getItem">): boolean {
  return storage.getItem(ONBOARDING_KEY) === "1";
}

export function markOnboardingDone(storage: Pick<Storage, "setItem">): void {
  storage.setItem(ONBOARDING_KEY, "1");
}
