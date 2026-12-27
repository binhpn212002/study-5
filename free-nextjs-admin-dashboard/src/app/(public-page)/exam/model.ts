import bank from "./bank.json";
import bank2 from "./bank2.json";
import bank3 from "./bank3.json";

export type Question = {
  prompt: string;
  options: string[];
  answer: string;
  mode: string;
  audio?: number;
  script?: string;
};
export const sets: Question[][][] = [bank.papers, bank2.papers, bank3.papers];
export function questionsFor(a: Attempt) {
  return sets[a.version ?? 0][a.paper];
}
export function setLabel(version = 0) {
  return "Đề " + String(version + 1).padStart(2, "0");
}
export const roman: Record<string, string> = {
  ...bank3.roman,
  ...bank2.roman,
  ...bank.roman,
};
export const titles = ["HSK 1", "HSK 2", "HSK 3", "HSK 3 · Nói"];
export type Phase = {
  label: string;
  from: number;
  to: number;
  seconds: number;
  timed?: boolean;
  prepare?: boolean;
};
function main(n: number, listen: number, read: number, write: number): Phase[] {
  const steps: Phase[] = [
    { label: "Nghe", from: 0, to: n, seconds: listen * 60, timed: true },
    {
      label: "Kiểm tra phiếu nghe",
      from: 0,
      to: n,
      seconds: n === 30 ? 300 : 180,
    },
    { label: "Đọc", from: n, to: 2 * n, seconds: read * 60 },
  ];
  if (write)
    steps.push({
      label: "Viết",
      from: 2 * n,
      to: 2 * n + 10,
      seconds: write * 60,
    });
  return steps;
}
export const schedules: Phase[][] = [
  main(20, 12, 20, 0),
  main(25, 17, 25, 10),
  main(30, 23, 30, 20),
  [
    { label: "Nghe và nhắc lại", from: 0, to: 8, seconds: 200, timed: true },
    { label: "Nói theo tranh", from: 8, to: 13, seconds: 160, timed: true },
    ...[13, 14].flatMap((from) => [
      { label: "Chuẩn bị", from, to: from + 1, seconds: 180, prepare: true },
      { label: "Trả lời", from, to: from + 1, seconds: 90, timed: true },
    ]),
  ],
];
const picture = "Nghe và chọn hình",
  reply = "Ghép câu với lời đáp",
  fill = "Chọn từ điền vào chỗ trống",
  read = "Đọc và chọn đáp án",
  listen = "Nghe và chọn đáp án",
  match = "Ghép câu với hình",
  write = "Điền một chữ Hán theo pinyin";
export const parts: [number, string][][] = [
  [
    [5, picture],
    [10, "Nghe và chọn lời đáp"],
    [15, picture],
    [20, listen],
    [25, match],
    [30, reply],
    [35, fill],
    [40, read],
  ],
  [
    [5, picture],
    [15, picture],
    [25, listen],
    [30, match],
    [35, fill],
    [45, reply],
    [50, read],
    [55, "Chọn bộ phận còn thiếu của chữ"],
    [60, write],
  ],
  [
    [10, picture],
    [20, "Nghe hội thoại và chọn đáp án"],
    [30, listen],
    [40, reply],
    [50, fill],
    [60, read],
    [65, write],
    [70, "Nhìn hình và đặt câu với từ đã cho"],
  ],
  [
    [8, "Nghe rồi nhắc lại"],
    [13, "Nhìn hình và nói một câu"],
    [15, "Trả lời câu hỏi bằng tiếng Trung"],
  ],
];
export type Attempt = {
  owner?: string;
  started?: number;
  submission?: string;
  savedId?: string;
  answerKey?: string[];
  paper: number;
  version?: number; // Older saved attempts used the first set.
  step: number;
  end: number;
  index: number;
  answers: string[];
  finished?: number;
};
export function start(paper: number, now = Date.now(), version = 0): Attempt {
  return {
    paper,
    version,
    step: 0,
    end: now + schedules[paper][0].seconds * 1000,
    index: 0,
    answers: sets[version][paper].map(() => ""),
  };
}
export function advance(a: Attempt, at: number): Attempt {
  const step = a.step + 1,
    next = schedules[a.paper][step];
  return next
    ? { ...a, step, index: next.from, end: at + next.seconds * 1000 }
    : { ...a, finished: at };
}
export function tick(a: Attempt, now: number): Attempt {
  if (a.finished) return a;
  while (now >= a.end) {
    a = advance(a, a.end);
    if (a.finished) return a;
  }
  const phase = schedules[a.paper][a.step];
  if (!phase.timed) return a;
  const index = Math.max(
    phase.from,
    phase.to -
      Math.ceil(
        ((a.end - now) * (phase.to - phase.from)) / (phase.seconds * 1000),
      ),
  );
  return index === a.index ? a : { ...a, index };
}
// Skip only the unused time of this item, keeping later items on their full slots.
export function nextQuestion(a: Attempt, now: number): Attempt {
  const current = tick(a, now);
  if (current.finished || current.step !== a.step || current.index !== a.index)
    return current;
  const phase = schedules[a.paper][a.step];
  if (a.index + 1 >= phase.to) return a;
  const index = a.index + 1;
  const slotMs = (phase.seconds * 1000) / (phase.to - phase.from);
  return {
    ...a,
    index,
    end: phase.timed ? now + (phase.to - index) * slotMs : a.end,
  };
}

export function grade(q: Question, value: string) {
  if (q.mode === "speak" || q.mode === "sentence") return null;
  return q.answer === value.trim();
}
