import type { Exercise, Word } from "./types";

export const c = (id: string, prompt: string, options: string[], answer: string): Exercise => ({
  type: "choice", id, prompt, options, answer,
});
export const l = (id: string, audio: string, options: string[], answer: string): Exercise => ({
  type: "listen", id, audio, options, answer,
});
export const o = (id: string, prompt: string, words: string[], answer: string): Exercise => ({
  type: "order", id, prompt, words, answer,
});
export const w = (id: string, prompt: string, answer: string, accept?: string[]): Exercise => ({
  type: "write", id, prompt, answer, ...(accept ? { accept } : {}),
});
export const word = (en: string, uz: string, say: string, icon?: string): Word => ({ en, uz, say, icon });
