import { useState } from "react";
import { useTranslation } from "react-i18next";
import { X, ExternalLink } from "lucide-react";
import {
  StepId,
  STEPS,
  WizardState,
  canProceed,
  nextStep,
  prevStep,
  progress,
  isOptional,
  markOnboardingDone,
} from "./wizardLogic";
import { LANGUAGES } from "../lib/constants/languages";
import { useSettings } from "../hooks/useSettings";

export interface OnboardingWizardProps {
  onClose: () => void;
  onOpenSettings?: (section?: string) => void;
}

export function OnboardingWizard({
  onClose,
  onOpenSettings,
}: OnboardingWizardProps) {
  const { t } = useTranslation();
  const { settings, updateSetting } = useSettings();

  const [step, setStep] = useState<StepId>("language");
  const [state, setState] = useState<WizardState>({
    language: settings?.selected_language || "auto",
    hotkey:
      settings?.bindings?.transcribe?.current_binding || "Ctrl+Shift+Space",
    tried: false,
  });

  const handleFinish = () => {
    markOnboardingDone(window.localStorage);
    onClose();
  };

  const handleNext = () => {
    const n = nextStep(step);
    if (n) {
      setStep(n);
    } else {
      handleFinish();
    }
  };

  const handleBack = () => {
    const p = prevStep(step);
    if (p) {
      setStep(p);
    }
  };

  const handleLanguageChange = (lang: string) => {
    setState((prev) => ({ ...prev, language: lang }));
    updateSetting("selected_language", lang);
  };

  const isLastStep = step === STEPS[STEPS.length - 1];
  const canContinue = canProceed(step, state);
  const currentProgress = progress(step);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-wizard-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ground/80 backdrop-blur-sm p-4"
    >
      <div className="relative w-full max-w-lg rounded-xl border border-edge bg-surface p-6 shadow-2xl flex flex-col gap-6 text-primary">
        {/* Header */}
        <div className="flex flex-col gap-1 pr-8">
          <h2
            id="onboarding-wizard-title"
            className="text-2xl font-bold font-display text-primary"
          >
            {t("onboarding.title")}
          </h2>
          <p className="text-sm text-secondary">{t("onboarding.subtitle")}</p>
          <button
            type="button"
            onClick={handleFinish}
            aria-label={t("tray.cancel")}
            className="absolute top-4 right-4 p-1.5 rounded-lg border border-edge bg-surface-raised text-secondary hover:text-primary hover:bg-edge transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="h-1.5 w-full rounded-full bg-surface-raised overflow-hidden">
          <div
            className="h-full bg-accent transition-all duration-300"
            style={{ width: `${Math.round(currentProgress * 100)}%` }}
          />
        </div>

        {/* Step Content */}
        <div className="flex flex-col gap-4 min-h-[160px] justify-center">
          {step === "language" && (
            <div className="flex flex-col gap-3">
              <div>
                <h3 className="text-lg font-semibold text-primary">
                  {t("onboarding.step.language.title")}
                </h3>
                <p className="text-xs text-secondary">
                  {t("onboarding.step.language.hint")}
                </p>
              </div>
              <select
                value={state.language || "auto"}
                onChange={(e) => handleLanguageChange(e.target.value)}
                className="w-full rounded-lg border border-edge bg-surface-raised p-2.5 text-sm text-primary focus:outline-none focus:border-accent"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.value} value={lang.value}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Шага «модель» нет намеренно: её спрашивает легаси-поток первого
              запуска (App.tsx: accessibility -> model), см. wizardLogic. */}

          {step === "hotkey" && (
            <div className="flex flex-col gap-3">
              <div>
                <h3 className="text-lg font-semibold text-primary">
                  {t("onboarding.step.hotkey.title")}
                </h3>
                <p className="text-xs text-secondary">
                  {t("onboarding.step.hotkey.hint")}
                </p>
              </div>
              <div className="rounded-lg border border-edge bg-surface-raised p-4 flex flex-col items-center justify-center gap-3">
                <span className="inline-block px-3 py-1.5 rounded-md border border-edge bg-surface font-data text-accent text-base">
                  {state.hotkey}
                </span>
                {onOpenSettings && (
                  <button
                    type="button"
                    onClick={() => onOpenSettings("general")}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-edge bg-surface p-2 text-xs text-primary hover:bg-edge transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    {t("onboarding.openSettings")}
                  </button>
                )}
              </div>
            </div>
          )}

          {step === "tryout" && (
            <div className="flex flex-col gap-3">
              <div>
                <h3 className="text-lg font-semibold text-primary">
                  {t("onboarding.step.tryout.title")}
                </h3>
                <p className="text-xs text-secondary">
                  {t("onboarding.step.tryout.hint")}
                </p>
              </div>
              <div className="rounded-lg border border-edge bg-surface-raised p-4 text-center text-sm text-secondary">
                <p>{t("shell.home.paletteHint")}</p>
              </div>
            </div>
          )}

          {step === "enhance" && (
            <div className="flex flex-col gap-3">
              <div>
                <h3 className="text-lg font-semibold text-primary">
                  {t("onboarding.step.enhance.title")}
                </h3>
                <p className="text-xs text-secondary">
                  {t("onboarding.step.enhance.hint")}
                </p>
              </div>
              <div className="rounded-lg border border-edge bg-surface-raised p-4 flex flex-col gap-2">
                <p className="text-xs text-secondary">
                  {t("settings.postProcessing.prompts.title")}
                </p>
                {onOpenSettings && (
                  <button
                    type="button"
                    onClick={() => onOpenSettings("postProcessing")}
                    className="mt-2 inline-flex items-center justify-center gap-2 rounded-lg border border-edge bg-surface p-2 text-xs text-primary hover:bg-edge transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    {t("onboarding.openSettings")}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="flex items-center justify-between pt-2 border-t border-edge">
          <button
            type="button"
            onClick={handleBack}
            disabled={step === "language"}
            className="px-4 py-2 rounded-lg border border-edge bg-surface-raised text-sm text-primary hover:bg-edge transition-colors disabled:opacity-40 disabled:pointer-events-none"
          >
            {t("onboarding.back")}
          </button>

          <div className="flex items-center gap-2">
            {isOptional(step) && !isLastStep && (
              <button
                type="button"
                onClick={handleNext}
                className="px-4 py-2 rounded-lg border border-edge bg-surface text-sm text-secondary hover:text-primary transition-colors"
              >
                {t("onboarding.skip")}
              </button>
            )}

            <button
              type="button"
              onClick={handleNext}
              disabled={!canContinue}
              className="px-4 py-2 rounded-lg bg-accent text-ground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-40 disabled:pointer-events-none"
            >
              {isLastStep ? t("onboarding.finish") : t("onboarding.next")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
