"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Clock3,
  Headphones,
  Mic,
  BookOpen,
  PenLine,
  Volume2,
  CheckCircle2,
} from "lucide-react";
import {
  advance,
  nextQuestion,
  Attempt,
  sets,
  questionsFor,
  setLabel,
  parts,
  roman,
  schedules,
  start,
  tick,
  titles,
} from "./model";
import styles from "./exam.module.css";

import Link from "next/link";
import { Results } from "./Results";
import { account, storageKey, saveAttempt, duration } from "./attempts";
const icons = [Headphones, BookOpen, PenLine, Mic];
const time = (n: number) =>
  [Math.floor(n / 60), n % 60].map((v) => String(v).padStart(2, "0")).join(":");
const file = (id: number) => "/exam/" + id + ".mp3";
function Text({ value, pinyin }: { value: string; pinyin: boolean }) {
  return (
    <span lang="zh-CN">
      {pinyin && roman[value] && <small>{roman[value]}</small>}
      {value}
    </span>
  );
}
export default function Exam() {
  const [saveError, fail] = useState(false);
  const [retry, retrySave] = useState(0);
  const [signedIn, sign] = useState(false);
  const [attempt, set] = useState<Attempt | null>(null);
  const [now, clock] = useState(0);
  const [version, chooseVersion] = useState(0);
  const [selected, select] = useState<number | null>(null);
  const [confirm, ask] = useState<number | null>(null);
  const [warning, warn] = useState("");
  const [blocked, block] = useState(false);
  const [mic, onMic] = useState(false);
  const [clips, saveClips] = useState<Record<number, string>>({});
  const stream = useRef<MediaStream | null>(null);
  const urls = useRef<string[]>([]);
  const audio = useRef<HTMLAudioElement>(null);
  const active = !!attempt && !attempt.finished;
  const paper = attempt?.paper ?? 0;
  const index = attempt?.index ?? 0;
  const phase = schedules[paper][attempt?.step ?? 0];
  const questions = attempt ? questionsFor(attempt) : sets[0][0];
  const q = questions[index];
  const listen =
    active && (phase.prepare || (phase.timed && !(paper === 3 && index >= 13)))
      ? q.audio
      : undefined;
  const oral = paper === 3;
  const left = Math.max(0, Math.ceil(((attempt?.end ?? 0) - now) / 1000));
  const slot = phase.seconds / (phase.to - phase.from);
  const remaining = left - (phase.to - index - 1) * slot;
  const responseTime = index < 8 ? 10 : index < 13 ? 15 : 90;
  const speaking = active && oral && phase.timed && remaining <= responseTime;

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const t = Date.now();
      clock(t);
      try {
        const owner = account();
        sign(!!owner);
        const saved = sessionStorage.getItem(storageKey(owner));
        const previous: Attempt | null = saved
          ? tick(JSON.parse(saved), t)
          : null;
        const params = new URLSearchParams(window.location.search);
        const level = Number(params.get("paper")),
          v = Number(params.get("version"));
        if (
          params.has("paper") &&
          params.has("version") &&
          sets[v]?.[level] &&
          (!previous || previous.savedId)
        ) {
          select(level);
          chooseVersion(v);
          sessionStorage.removeItem(storageKey(owner));
          window.history.replaceState(null, "", "/exam");
        } else if (previous) set(previous);
      } catch {
        warn("Không thể khôi phục bài làm.");
      }
    });
    const list = urls.current;
    return () => {
      stream.current?.getTracks().forEach((t) => t.stop());
      cancelAnimationFrame(frame);
      list.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);
  useEffect(() => {
    try {
      if (attempt)
        sessionStorage.setItem(
          storageKey(attempt.owner),
          JSON.stringify(attempt),
        );
    } catch {
      queueMicrotask(() =>
        warn("Trình duyệt không lưu được tiến độ. Hãy giữ trang này mở."),
      );
    }
  }, [attempt]);
  useEffect(() => {
    if (!attempt?.finished || !attempt.owner || attempt.savedId) return;
    let active = true;
    saveAttempt(attempt)
      .then(({ id }) => {
        if (active) set({ ...attempt, savedId: id });
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [attempt, retry]);
  useEffect(() => {
    if (!active) return;
    const interval = setInterval(() => {
      const t = Date.now();
      clock(t);
      set((a) => a && tick(a, t));
    }, 250);
    return () => clearInterval(interval);
  }, [active]);

  useEffect(() => {
    const player = audio.current;
    if (!listen || !player) return;
    let plays = 0,
      alive = true;
    player.onplaying = () => block(false);
    player.src = file(listen);
    const play = () => {
      player.play().catch(() => {
        if (alive) block(true);
      });
    };
    player.onended = () => {
      if (!oral && ++plays < 2) play();
    };
    play();
    return () => {
      alive = false;
      player.pause();
      player.onended = null;
      player.onplaying = null;
    };
  }, [listen, oral]);
  useEffect(() => {
    if (!speaking || !stream.current || !mic) return;
    try {
      const rec = new MediaRecorder(stream.current);
      rec.ondataavailable = (e) => {
        if (!e.data.size) return;
        const url = URL.createObjectURL(e.data);
        urls.current.push(url);
        saveClips((old) => ({ ...old, [index]: url }));
      };
      rec.start();
      return () => {
        if (rec.state !== "inactive") rec.stop();
      };
    } catch {
      queueMicrotask(() =>
        warn("Không thể ghi âm. Bạn vẫn có thể luyện nói trực tiếp."),
      );
    }
  }, [speaking, index, mic]);
  useEffect(() => {
    if (active) return;
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }, [active]);
  function reset() {
    onMic(false);
    fail(false);
    set(null);
    select(null);
    ask(null);
    warn("");
    saveClips({});
    urls.current.forEach((url) => URL.revokeObjectURL(url));
    urls.current = [];
    try {
      sessionStorage.removeItem(storageKey(attempt?.owner));
    } catch {
      warn("Không thể xóa tiến độ trong trình duyệt.");
    }
    window.scrollTo(0, 0);
  }
  async function enableMic() {
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });
      onMic(true);
      warn("");
    } catch {
      warn(
        "Không truy cập được micro. Bạn vẫn có thể thi nói mà không ghi âm.",
      );
    }
  }
  function answer(value: string) {
    set((a) => {
      if (!a || a.finished || Date.now() >= a.end) return a;
      const answers = [...a.answers];
      answers[a.index] = value;
      return { ...a, answers };
    });
  }
  const missing = attempt?.answers
    .slice(phase.from, phase.to)
    .filter((v) => !v.trim()).length;
  return (
    <main className={styles.wrap} lang="vi">
      <audio ref={audio} />
      <div className={styles.eyebrow}>HSK 3.0　 /　 模拟考试</div>
      {warning && <p role="alert">{warning}</p>}
      {!attempt ? (
        <>
          <div className={styles.row}>
            <h1>Làm đề thi</h1>
            <Link className={styles.link} href="/exam/history">
              Lịch sử thi →
            </Link>
          </div>
          {!signedIn && (
            <p>
              <Link className={styles.link} href="/signin">
                Đăng nhập
              </Link>{" "}
              trước khi bắt đầu để lưu kết quả vào tài khoản.
            </p>
          )}
          <p>
            Mỗi mục có {sets.length} đề mô phỏng. Chọn cấp độ rồi chọn số đề.
            Đồng hồ chạy riêng cho từng phần và tự chuyển khi hết giờ.
          </p>
          <div className={styles.cards}>
            {titles.map((title, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={title}
                  aria-pressed={selected === i}
                  onClick={() => {
                    select(i);
                    warn("");
                    if (i !== 3) {
                      stream.current?.getTracks().forEach((t) => t.stop());
                      stream.current = null;
                      onMic(false);
                    }
                  }}
                >
                  <Icon size={25} />
                  <strong>{title}</strong>
                  <span>
                    {sets[0][i].length} câu · {[40, 60, 83, 15][i]} phút
                  </span>
                  <small>
                    {
                      [
                        "Nghe · Đọc",
                        "Nghe · Đọc · Viết",
                        "Nghe · Đọc · Viết",
                        "Nhắc lại · Tả tranh · Trả lời",
                      ][i]
                    }
                  </small>
                  <ArrowRight size={19} />
                </button>
              );
            })}
          </div>
          {selected !== null ? (
            <section className={styles.panel}>
              <h2>{titles[selected]} · Chọn đề</h2>
              <div
                className={styles.versions}
                role="group"
                aria-label="Chọn số đề"
              >
                {sets.map((_, v) => (
                  <button
                    key={v}
                    aria-pressed={version === v}
                    onClick={() => chooseVersion(v)}
                  >
                    {setLabel(v)}
                  </button>
                ))}
              </div>
              {selected === 3 ? (
                <>
                  <p>
                    8 câu nhắc lại, 5 câu nói theo hình và 2 câu trả lời tự do.
                    Mỗi câu tự do có 3 phút chuẩn bị và 90 giây trả lời. Phần
                    nói tự đánh giá.
                  </p>
                  <p>
                    Nếu bật micro, bản ghi chỉ có trong tab này cho tới khi tải
                    lại hoặc rời trang. Micro chỉ ghi trong khoảng trả lời.
                  </p>
                  <button disabled={mic} onClick={enableMic}>
                    {mic ? "Đã bật micro" : "Bật micro để nghe lại"}
                  </button>
                </>
              ) : (
                <>
                  <p>
                    Thời lượng trên gồm 5 phút điền thông tin. Bản này bỏ qua
                    bước đó và bắt đầu ngay phần nghe. Mỗi đoạn tự phát hai lần.
                    Hết phần nghe, bạn có thời gian kiểm tra phiếu trước khi
                    chuyển sang đọc.
                  </p>
                  {schedules[selected].map((s) => (
                    <div className={styles.line} key={s.label}>
                      <strong>{s.label}</strong>
                      <span>
                        Câu {s.from + 1}–{s.to}
                      </span>
                      <span>{s.seconds / 60} phút</span>
                    </div>
                  ))}
                  {selected === 2 && (
                    <p>
                      Sau bài chính, chọn riêng HSK 3 · Nói để hoàn thành cả hai
                      bài. Câu đặt câu được tự đánh giá.
                    </p>
                  )}
                </>
              )}
              <p>Thử âm thanh trước khi bắt đầu</p>
              <audio controls preload="none" src="/exam/check.mp3" />
              <button
                className={styles.primary}
                onClick={() => {
                  const t = Date.now();
                  clock(t);
                  const owner = account();
                  set({
                    ...start(selected, t, version),
                    owner,
                    started: t,
                    submission: owner ? crypto.randomUUID() : undefined,
                  });
                  window.scrollTo(0, 0);
                }}
              >
                Bắt đầu làm bài <ArrowRight size={18} />
              </button>
            </section>
          ) : (
            <p>Chọn cấp độ để xem các phần thi và thử âm thanh.</p>
          )}
          <p>
            Đề tự soạn theo cấu trúc HSK 3.0. Âm thanh dùng giọng tổng hợp và
            tranh dùng biểu tượng. Tiến độ lưu trong tab này, thời gian vẫn chạy
            khi tải lại.
          </p>
        </>
      ) : attempt.finished ? (
        <>
          <div className={styles.panel} role="status">
            {attempt.started && (
              <strong>
                Thời gian làm bài ·{" "}
                {duration(attempt.finished - attempt.started)}
              </strong>
            )}
            {!attempt.owner ? (
              <p>
                Bài này chỉ lưu trong tab. Đăng nhập trước lần thi tiếp theo để
                lưu lịch sử.
              </p>
            ) : attempt.savedId ? (
              <p>
                Đã lưu kết quả.{" "}
                <Link className={styles.link} href="/exam/history">
                  Xem lịch sử thi →
                </Link>
              </p>
            ) : saveError ? (
              <p>
                Chưa lưu được. Kiểm tra kết nối và tài khoản.{" "}
                <button
                  onClick={() => {
                    fail(false);
                    retrySave((n) => n + 1);
                  }}
                >
                  Thử lưu lại
                </button>
              </p>
            ) : (
              <p>Đang lưu kết quả…</p>
            )}
          </div>
          <Results
            a={attempt}
            clips={clips}
            back={() => {
              if (
                !attempt.owner ||
                attempt.savedId ||
                window.confirm(
                  "Bài này chưa lưu vào tài khoản. Bạn muốn bỏ kết quả?",
                )
              )
                reset();
            }}
          />
        </>
      ) : (
        <>
          <div className={styles.row}>
            <h2>
              {titles[paper]} · {setLabel(attempt.version)} · {phase.label}
            </h2>
            <strong className={styles.clock}>
              <Clock3 size={19} />
              {time(left)}
            </strong>
          </div>
          <progress
            value={index - phase.from + 1}
            max={phase.to - phase.from}
          />
          <section className={styles.panel}>
            <div className={styles.row}>
              <b>
                Câu {index + 1} / {questions.length}
              </b>
              <span>{parts[paper].find(([n]) => index < n)?.[1]}</span>
            </div>
            {phase.timed && (
              <p>
                {oral
                  ? speaking
                    ? mic
                      ? "● Đang ghi âm"
                      : "Hãy nói ngay"
                    : "Chuẩn bị"
                  : "Tự chuyển câu"}{" "}
                ·{" "}
                {Math.ceil(
                  oral && !speaking ? remaining - responseTime : remaining,
                )}{" "}
                giây
              </p>
            )}
            {listen && (
              <button
                type="button"
                className={styles.sound}
                onClick={() => {
                  const player = audio.current;
                  if (!player) return;
                  // A manual replay replaces any remaining automatic repeat.
                  if (!blocked) player.onended = null;
                  if (player.error) player.load();
                  player.currentTime = 0;
                  player.play().catch((error) => {
                    if (error.name !== "AbortError") block(true);
                  });
                }}
              >
                <Volume2 aria-hidden="true" />
                {blocked ? "Phát âm thanh" : "Nghe lại tiếng Trung"}
              </button>
            )}
            {q.prompt && (
              <div className={styles.prompt}>
                <Text
                  value={q.prompt}
                  pinyin={paper < 2 && phase.label === "Đọc"}
                />
              </div>
            )}
            {q.mode === "choice" ? (
              <div className={styles.options}>
                {q.options.map((v, k) => (
                  <button
                    key={v}
                    aria-pressed={attempt.answers[index] === v}
                    onClick={() => answer(v)}
                  >
                    <b>{"ABCDEF"[k]}</b>
                    <span
                      className={
                        /\p{Extended_Pictographic}/u.test(v)
                          ? styles.picture
                          : undefined
                      }
                    >
                      <Text
                        value={v}
                        pinyin={paper < 2 && phase.label !== "Viết"}
                      />
                    </span>
                  </button>
                ))}
              </div>
            ) : q.mode === "speak" ? (
              <p>
                {phase.prepare
                  ? "Suy nghĩ và chuẩn bị câu trả lời."
                  : mic
                    ? "Bản ghi sẽ có trong phần xem lại."
                    : "Luyện nói trực tiếp, không ghi âm."}
              </p>
            ) : (
              <input
                key={index}
                lang="zh-CN"
                autoComplete="off"
                maxLength={500}
                placeholder={
                  q.mode === "input"
                    ? "Nhập một chữ Hán"
                    : "Nhập câu tiếng Trung"
                }
                aria-label="Câu trả lời"
                value={attempt.answers[index]}
                onChange={(e) => answer(e.target.value)}
              />
            )}
            {!phase.prepare && (
              <div className={styles.row}>
                {!phase.timed && (
                  <button
                    disabled={index === phase.from}
                    onClick={() => set({ ...attempt, index: index - 1 })}
                  >
                    Câu trước
                  </button>
                )}
                {!oral && <span>Còn {missing} câu trống</span>}
                {index + 1 < phase.to && (
                  <button
                    className={styles.primary}
                    onClick={() => {
                      const t = Date.now();
                      clock(t);
                      set((current) =>
                        current &&
                        current.step === attempt.step &&
                        current.index === index
                          ? nextQuestion(current, t)
                          : current,
                      );
                      ask(null);
                      window.scrollTo(0, 0);
                    }}
                  >
                    Câu tiếp theo <ArrowRight size={17} />
                  </button>
                )}
              </div>
            )}
            {!phase.timed && !phase.prepare && (
              <div className={styles.grid}>
                {attempt.answers.map((v, i) =>
                  i >= phase.from && i < phase.to ? (
                    <button
                      key={i}
                      aria-current={i === index ? "step" : undefined}
                      aria-pressed={!!v.trim()}
                      onClick={() => set({ ...attempt, index: i })}
                    >
                      {i + 1}
                    </button>
                  ) : null,
                )}
              </div>
            )}
          </section>
          {confirm === attempt.step ? (
            <section className={styles.panel}>
              <h3>
                {phase.timed || phase.prepare
                  ? "Kết thúc phần này sớm?"
                  : `Còn ${missing} câu trống. Xác nhận kết thúc phần này?`}
              </h3>
              <p>
                {attempt.step === 0 && !oral
                  ? "Bạn sẽ chuyển sang kiểm tra phiếu nghe."
                  : "Sau khi xác nhận, bạn không thể quay lại phần này."}
              </p>
              <div className={styles.row}>
                <button onClick={() => ask(null)}>Tiếp tục làm</button>
                <button
                  className={styles.primary}
                  onClick={() => {
                    const t = Date.now();
                    clock(t);
                    set(tick(advance(attempt, Math.min(attempt.end, t)), t));
                    ask(null);
                    window.scrollTo(0, 0);
                  }}
                >
                  Xác nhận
                </button>
              </div>
            </section>
          ) : (
            <div className={styles.row}>
              <button
                onClick={() => {
                  if (window.confirm("Hủy bài và xóa các câu trả lời?"))
                    reset();
                }}
              >
                Hủy bài
              </button>
              <button
                className={styles.primary}
                onClick={() => ask(attempt.step)}
              >
                <CheckCircle2 size={17} />
                {attempt.step === schedules[paper].length - 1
                  ? "Nộp bài"
                  : "Kết thúc phần"}
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
