import { describe, it, expect } from "vitest";
import {
  STEPS,
  emptyState,
  canProceed,
  nextStep,
  prevStep,
  progress,
  isOptional,
  ONBOARDING_KEY,
  isOnboardingDone,
  markOnboardingDone,
} from "./wizardLogic";

describe("порядок шагов", () => {
  it("идёт язык → хоткей → проба → энхансмент (без шага модели)", () => {
    // Модель спрашивает легаси-поток первого запуска — второй раз не спрашиваем.
    expect(STEPS).toEqual(["language", "hotkey", "tryout", "enhance"]);
    expect(STEPS).not.toContain("model");
  });
  it("next/prev на краях возвращают null", () => {
    expect(prevStep("language")).toBeNull();
    expect(nextStep("enhance")).toBeNull();
    expect(nextStep("language")).toBe("hotkey");
    expect(prevStep("hotkey")).toBe("language");
  });
  it("прогресс монотонно растёт и заканчивается единицей", () => {
    const vals = STEPS.map(progress);
    expect(vals[vals.length - 1]).toBe(1);
    for (let i = 1; i < vals.length; i++)
      expect(vals[i]).toBeGreaterThan(vals[i - 1]);
  });
});

describe("canProceed", () => {
  it("обязательные шаги требуют своего выбора", () => {
    expect(canProceed("language", emptyState)).toBe(false);
    expect(canProceed("language", { ...emptyState, language: "ru" })).toBe(
      true,
    );
    expect(canProceed("hotkey", { ...emptyState, hotkey: null })).toBe(false);
    expect(
      canProceed("hotkey", { ...emptyState, hotkey: "ctrl+shift+space" }),
    ).toBe(true);
  });
  it("необязательные шаги пропускаются всегда", () => {
    expect(isOptional("tryout")).toBe(true);
    expect(isOptional("enhance")).toBe(true);
    expect(canProceed("tryout", emptyState)).toBe(true);
    expect(canProceed("enhance", emptyState)).toBe(true);
  });
  it("язык из пробелов не считается выбором", () => {
    expect(canProceed("language", { ...emptyState, language: "   " })).toBe(
      false,
    );
  });
});

describe("флаг завершения", () => {
  it("пустое хранилище = не пройдено", () => {
    expect(isOnboardingDone({ getItem: () => null })).toBe(false);
  });
  it("после отметки читается как пройдено", () => {
    const bag: Record<string, string> = {};
    markOnboardingDone({
      setItem: (k, v) => {
        bag[k] = v;
      },
    });
    expect(bag[ONBOARDING_KEY]).toBeTruthy();
    expect(isOnboardingDone({ getItem: (k) => bag[k] ?? null })).toBe(true);
  });
  it("посторонее значение не считается пройденным", () => {
    expect(isOnboardingDone({ getItem: () => "maybe" })).toBe(false);
  });
});
