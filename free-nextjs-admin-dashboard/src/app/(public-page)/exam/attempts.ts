import { api } from "@/lib/axios";
import type { Attempt } from "./model";

export type Summary = {
  id: string;
  paper: number;
  version: number;
  started: string;
  finished: string;
  scores: { label: string; total: number; correct: number }[];
};
export type Detail = Summary & { answers: string[]; answerKey: string[] };
export function account(): string | undefined {
  // Used only for tab storage. The API verifies identity independently.
  try {
    const token = localStorage.getItem("access_token");
    if (!token) return;
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload)).sub;
  } catch {
    return;
  }
}
export function storageKey(owner?: string) {
  return "hsk.practice.v1" + (owner ? "." + owner : "");
}
export async function saveAttempt(a: Attempt) {
  const { owner, submission, paper, version, started, finished, answers } = a;
  if (!owner || owner !== account()) throw new Error("Account changed");
  return (
    await api.post<Summary>(
      "/exam-attempts",
      { owner, submission, paper, version, started, finished, answers },
      { timeout: 12000 },
    )
  ).data;
}
export const listAttempts = async () =>
  (await api.get<Summary[]>("/exam-attempts")).data;
export const getAttempt = async (id: string) =>
  (await api.get<Detail>("/exam-attempts/" + id)).data;
export function duration(ms: number) {
  const seconds = Math.floor(ms / 1000);
  return Math.floor(seconds / 60) + " phút " + (seconds % 60) + " giây";
}
