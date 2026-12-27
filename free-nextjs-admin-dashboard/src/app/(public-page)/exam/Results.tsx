import { useState } from "react";
import {
  Attempt,
  grade,
  questionsFor,
  schedules,
  setLabel,
  titles,
} from "./model";
import styles from "./exam.module.css";
const file = (id: number) => "/exam/" + id + ".mp3";
export function Results({
  a,
  back,
  clips,
}: {
  a: Attempt;
  back: () => void;
  clips: Record<number, string>;
}) {
  const [onlyErrors, filter] = useState(false);
  const questions = questionsFor(a).map((q, i) => ({
    ...q,
    answer: a.answerKey?.[i] ?? q.answer,
  }));
  const scores = questions.map((q, i) => grade(q, a.answers[i]));
  const count = scores.filter((x) => x !== null).length;
  const correct = scores.filter(Boolean).length;
  return (
    <>
      <div className={styles.panel}>
        <div className={styles.row}>
          <h2>
            {titles[a.paper]} · {setLabel(a.version)} · Kết quả
          </h2>
          <button onClick={back}>
            {a.answerKey ? "Về lịch sử" : "Chọn đề khác"}
          </button>
        </div>
        {count > 0 && (
          <>
            <h1>
              {correct} / {count} câu đúng
            </h1>
            <div className={styles.row}>
              {schedules[a.paper]
                .filter((s) => s.label !== "Kiểm tra phiếu nghe")
                .map((s) => {
                  const section = scores
                    .slice(s.from, s.to)
                    .filter((x) => x !== null);
                  return (
                    <strong key={s.label}>
                      {s.label} · {section.filter(Boolean).length}/
                      {section.length}
                    </strong>
                  );
                })}
            </div>
            <p>
              {
                scores.filter((v, i) => v === false && !a.answers[i].trim())
                  .length
              }{" "}
              câu bỏ trống trong phần chấm tự động. Đây là kết quả luyện tập,
              không quy đổi sang điểm thi chính thức.
            </p>
          </>
        )}
        {count < questions.length && (
          <p>
            {questions.length - count} câu tự đánh giá. Đối chiếu với câu mẫu,
            kiểm tra nội dung, ngữ pháp và cách diễn đạt. Các câu trả lời khác
            vẫn có thể đúng.
          </p>
        )}
        {count > 0 && (
          <label>
            <input
              type="checkbox"
              checked={onlyErrors}
              onChange={(e) => filter(e.target.checked)}
            />{" "}
            Chỉ xem câu sai và bỏ trống
          </label>
        )}
      </div>
      {questions.map((q, i) =>
        onlyErrors && scores[i] !== false ? null : (
          <article className={styles.panel} key={i}>
            <h3>
              Câu {i + 1} ·{" "}
              {scores[i] === null
                ? "Tự đánh giá"
                : scores[i]
                  ? "✓ Đúng"
                  : a.answers[i]
                    ? "Sai"
                    : "Bỏ trống"}
            </h3>
            <div lang="zh-CN">{q.script || q.prompt}</div>
            {q.audio && <audio controls preload="none" src={file(q.audio)} />}
            {q.mode === "speak" ? (
              clips[i] ? (
                <>
                  <p>Bản ghi của bạn</p>
                  <audio controls src={clips[i]} />
                </>
              ) : (
                <p>Không có bản ghi.</p>
              )
            ) : (
              <p>Bạn chọn / viết · {a.answers[i] || "—"}</p>
            )}
            <strong>
              {scores[i] === null ? "Gợi ý" : "Đáp án"} · {q.answer}
            </strong>
          </article>
        ),
      )}
      <button onClick={back}>
        {a.answerKey ? "Về lịch sử" : "Quay về danh sách đề"}
      </button>
    </>
  );
}
