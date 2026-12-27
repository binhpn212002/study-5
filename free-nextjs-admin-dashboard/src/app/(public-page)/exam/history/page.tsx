"use client";
import { useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import Link from "next/link";
import { useState } from "react";
import { Results } from "../Results";
import { titles, setLabel } from "../model";
import { Summary, listAttempts, getAttempt, duration } from "../attempts";
import styles from "../exam.module.css";

function score(a: Summary) {
  const correct = a.scores.reduce((n, s) => n + s.correct, 0);
  const total = a.scores.reduce((n, s) => n + s.total, 0);
  return total ? Math.round((100 * correct) / total) : null;
}
function date(a: Summary) {
  return new Date(a.finished).toLocaleString("vi-VN", {
    dateStyle: "short",
    timeStyle: "short",
  });
}
function redo(a: Summary) {
  return (
    <Link
      className={styles.link}
      href={`/exam?paper=${a.paper}&version=${a.version}`}
    >
      Làm lại đề →
    </Link>
  );
}
function Progress({ rows }: { rows: Summary[] }) {
  const items = rows
    .filter((a) => a.scores.length)
    .slice(0, 10)
    .reverse();
  if (!items.length) return null;
  return (
    <section className={styles.panel}>
      <h2>Tiến bộ qua từng lần thi</h2>
      <p>
        Tỉ lệ đúng trên các câu chấm tự động, tối đa 10 bài gần nhất. Bài mới
        nhất nằm bên phải.
      </p>
      <div className={styles.chart}>
        {items.map((a) => (
          <div
            key={a.id}
            title={
              titles[a.paper] + " · " + setLabel(a.version) + " · " + date(a)
            }
          >
            <strong>{score(a)}%</strong>
            <div style={{ height: Math.max(2, score(a) ?? 0) }} />
            <small>
              {new Date(a.finished).toLocaleDateString("vi-VN", {
                day: "2-digit",
                month: "2-digit",
              })}
            </small>
          </div>
        ))}
      </div>
    </section>
  );
}
export default function History() {
  const [paper, filter] = useState(-1);
  const [id, open] = useState("");
  const [limit, show] = useState(10);
  const list = useQuery({
    queryKey: ["exam-attempts"],
    queryFn: listAttempts,
    retry: false,
    gcTime: 0,
  });
  const detail = useQuery({
    queryKey: ["exam-attempts", id],
    queryFn: () => getAttempt(id),
    enabled: !!id,
    retry: false,
    gcTime: 0,
  });
  const rows = (list.data ?? []).filter(
    (a) => paper === -1 || a.paper === paper,
  );
  const current = id ? detail : list;
  const a = detail.data;
  const error = current.error;
  const count = new Map<string, number>();
  const numbered = rows
    .slice()
    .reverse()
    .map((row) => {
      const key = row.paper + "-" + row.version;
      const n = (count.get(key) ?? 0) + 1;
      count.set(key, n);
      return { row, n };
    })
    .reverse();
  function view(key: string) {
    open(key);
    window.scrollTo(0, 0);
  }
  return (
    <main className={styles.wrap} lang="vi">
      <div className={styles.eyebrow}>HSK 3.0　 /　 考试记录</div>
      <div className={styles.row}>
        <h1>Lịch sử thi</h1>
        <Link href="/exam" className={styles.link}>
          Làm đề thi →
        </Link>
      </div>
      {current.isPending ? (
        <p>Đang tải kết quả…</p>
      ) : error ? (
        <div className={styles.panel}>
          {isAxiosError(error) && error.response?.status === 401 ? (
            <p>
              <Link className={styles.link} href="/signin">
                Đăng nhập
              </Link>{" "}
              để xem các bài đã nộp.
            </p>
          ) : (
            <button onClick={() => current.refetch()}>
              Không tải được kết quả · Thử lại
            </button>
          )}
          {id && <button onClick={() => view("")}>Về lịch sử</button>}
        </div>
      ) : id && a ? (
        <>
          <div className={styles.row}>
            <span>
              {date(a)} ·{" "}
              {duration(Date.parse(a.finished) - Date.parse(a.started))}
            </span>
            {redo(a)}
          </div>
          <Results
            clips={{}}
            back={() => view("")}
            a={{
              paper: a.paper,
              version: a.version,
              step: 0,
              index: 0,
              end: Date.parse(a.finished),
              answers: a.answers,
              answerKey: a.answerKey,
            }}
          />
        </>
      ) : (
        <>
          <div className={styles.filters}>
            {["Tất cả", ...titles].map((label, i) => (
              <button
                key={label}
                aria-pressed={paper === i - 1}
                onClick={() => {
                  filter(i - 1);
                  show(10);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <Progress rows={rows} />
          <h2>{rows.length} lượt thi</h2>
          {!rows.length && <p>Chưa có bài đã nộp trong mục này.</p>}
          {numbered.slice(0, limit).map(({ row, n }) => (
            <article key={row.id} className={styles.panel}>
              <div className={styles.row}>
                <h3>
                  {titles[row.paper]} · {setLabel(row.version)} · Lần {n}
                </h3>
                <strong>
                  {score(row) === null ? "Tự đánh giá" : score(row) + "% đúng"}
                </strong>
              </div>
              <p>
                {date(row)} ·{" "}
                {duration(Date.parse(row.finished) - Date.parse(row.started))}
              </p>
              {row.scores.length ? (
                <div className={styles.filters}>
                  {row.scores.map((s) => (
                    <strong key={s.label}>
                      {s.label} {s.correct}/{s.total}
                    </strong>
                  ))}
                </div>
              ) : (
                <p>Bản ghi âm không được lưu lên máy chủ.</p>
              )}
              <div className={styles.row}>
                <button onClick={() => view(row.id)}>Xem lại bài</button>
                {redo(row)}
              </div>
            </article>
          ))}
          {rows.length > limit && (
            <button onClick={() => show(limit + 10)}>Xem thêm</button>
          )}
        </>
      )}
    </main>
  );
}
