// The LINGVÆTICA method, the persona text and the questionnaire were contributed by an
// independent author; they are not the maintainer's own work. They are published under
// the MIT License with the author's permission. The author's name is available from the
// maintainer on request. The maintainer adapted the material to the languages in the app.

import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * LINGVÆTICA: язык, ответы анкеты лингвопрофиля и текущая сессия
 * диалога. Диалог персистится тоже — «поле настройки» не должно забывать
 * нить между перезапусками; новая сессия начинается явно кнопкой.
 */
export interface LinguaMessage {
  role: "user" | "tutor";
  text: string;
}

export interface LinguaState {
  languageId: string;
  answers: Record<string, string[]>;
  profileDone: boolean;
  messages: LinguaMessage[];
  setLanguage: (id: string) => void;
  setAnswer: (questionId: string, values: string[]) => void;
  finishProfile: () => void;
  resetProfile: () => void;
  pushMessage: (m: LinguaMessage) => void;
  clearSession: () => void;
}

export const useLinguaStore = create<LinguaState>()(
  persist(
    (set) => ({
      languageId: "san",
      answers: {},
      profileDone: false,
      messages: [],

      setLanguage: (id) => set({ languageId: id }),
      setAnswer: (questionId, values) =>
        set((s) => ({ answers: { ...s.answers, [questionId]: values } })),
      finishProfile: () => set({ profileDone: true }),
      resetProfile: () =>
        set({ profileDone: false, answers: {}, messages: [] }),
      pushMessage: (m) => set((s) => ({ messages: [...s.messages, m] })),
      clearSession: () => set({ messages: [] }),
    }),
    { name: "echo-lingua-store" },
  ),
);
