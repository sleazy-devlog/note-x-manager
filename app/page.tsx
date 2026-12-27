// ダッシュボード。Prisma経由でDB（ローカルはSQLite）から実データを読む。
// 追加・ステータス変更・削除・チェック切替は Server Actions（app/actions.ts）。

import { prisma } from "@/lib/prisma";
import { MEDIUMS, STATUSES } from "@/lib/constants";
import {
  createTask,
  deleteTask,
  toggleCheckItem,
  updateTaskStatus,
} from "./actions";

// DBの内容を常に最新で表示する（キャッシュしない）
export const dynamic = "force-dynamic";

function MediumLabel({ medium }: { medium: string }) {
  return medium === "NOTE" ? (
    <span className="medium medium-note">📝 note</span>
  ) : (
    <span className="medium medium-x">𝕏 X</span>
  );
}

function ProgressBar({ done, total }: { done: number; total: number }) {
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  return (
    <div className="progress" aria-label={`チェック ${done}/${total}`}>
      <div className="progress-track">
        <div
          className={`progress-fill${pct === 100 ? " is-complete" : ""}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="progress-text">
        チェック {done}/{total}
      </span>
    </div>
  );
}

export default async function DashboardPage() {
  const tasks = await prisma.task.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      checkItems: { orderBy: { sortOrder: "asc" } },
      metricSnapshots: { orderBy: { recordedOn: "desc" }, take: 1 },
    },
  });

  const nextTask = tasks.find((t) => t.status === "REVIEW");
  const publishedCount = tasks.filter((t) => t.status === "PUBLISHED").length;
  const activeCount = tasks.length - publishedCount;

  return (
    <div>
      <section className="hero">
        <div className="hero-main">
          <p className="hero-label">⭐ 次にやること</p>
          {nextTask ? (
            <>
              <h2 className="hero-title">
                「{nextTask.title}」を確認して進める
              </h2>
              <ProgressBar
                done={nextTask.checkItems.filter((c) => c.done).length}
                total={nextTask.checkItems.length}
              />
            </>
          ) : (
            <h2 className="hero-title">確認待ちのタスクはありません</h2>
          )}
        </div>
        <div className="hero-stats">
          <div className="stat">
            <span className="stat-value">{publishedCount}</span>
            <span className="stat-label">投稿済み</span>
          </div>
          <div className="stat">
            <span className="stat-value">{activeCount}</span>
            <span className="stat-label">進行中</span>
          </div>
          <div className="stat">
            <span className="stat-value">週3</span>
            <span className="stat-label">note 月・水・金</span>
          </div>
        </div>
      </section>

      <section className="add-task">
        <h2 className="add-task-title">➕ タスクを追加</h2>
        <form action={createTask} className="add-task-form">
          <input
            name="title"
            required
            placeholder="タイトル（例: データベースとは？）"
            className="input input-title"
          />
          <select name="medium" defaultValue="NOTE" className="input">
            {MEDIUMS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.icon} {m.label}
              </option>
            ))}
          </select>
          <select name="status" defaultValue="IDEA" className="input">
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.icon} {s.label}
              </option>
            ))}
          </select>
          <input name="memo" placeholder="メモ（任意）" className="input" />
          <button type="submit" className="btn-primary">
            追加する
          </button>
        </form>
      </section>

      <div className="board">
        {STATUSES.map((status) => {
          const columnTasks = tasks.filter((t) => t.status === status.value);
          return (
            <section key={status.value} className="column">
              <h2 className="column-head">
                <span className={status.badgeClass}>
                  {status.icon} {status.label}
                </span>
                <span className="count">{columnTasks.length}件</span>
              </h2>
              <p className="column-hint">{status.hint}</p>
              {columnTasks.length === 0 ? (
                <p className="empty">タスクはありません</p>
              ) : (
                <ul className="task-list">
                  {columnTasks.map((task) => {
                    const done = task.checkItems.filter((c) => c.done).length;
                    const latest = task.metricSnapshots[0];
                    return (
                      <li key={task.id} className="task-card">
                        <div className="task-top">
                          <MediumLabel medium={task.medium} />
                          {task.memo && (
                            <span className="due">🗓 {task.memo}</span>
                          )}
                        </div>
                        <p className="task-title">{task.title}</p>
                        <ProgressBar
                          done={done}
                          total={task.checkItems.length}
                        />
                        <details className="check-details">
                          <summary>チェックリスト</summary>
                          <ul className="check-list">
                            {task.checkItems.map((item) => (
                              <li key={item.id}>
                                <form action={toggleCheckItem}>
                                  <input type="hidden" name="id" value={item.id} />
                                  <button
                                    type="submit"
                                    className={`check-item${item.done ? " is-done" : ""}`}
                                    aria-pressed={item.done}
                                  >
                                    <span className="check-box">
                                      {item.done ? "✅" : "⬜"}
                                    </span>
                                    {item.label}
                                  </button>
                                </form>
                              </li>
                            ))}
                          </ul>
                        </details>
                        {latest && (
                          <p className="metrics">
                            📊 PV {latest.pageViews ?? "-"} / スキ{" "}
                            {latest.likes ?? "-"}
                          </p>
                        )}
                        {task.publishedUrl && (
                          <a
                            className="published-link"
                            href={task.publishedUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            投稿を開く →
                          </a>
                        )}
                        <div className="task-actions">
                          <form action={updateTaskStatus} className="status-form">
                            <input type="hidden" name="id" value={task.id} />
                            <select
                              name="status"
                              defaultValue={task.status}
                              className="input input-small"
                              aria-label="ステータス"
                            >
                              {STATUSES.map((s) => (
                                <option key={s.value} value={s.value}>
                                  {s.icon} {s.label}
                                </option>
                              ))}
                            </select>
                            <button type="submit" className="btn-ghost">
                              移動
                            </button>
                          </form>
                          <form action={deleteTask}>
                            <input type="hidden" name="id" value={task.id} />
                            <button
                              type="submit"
                              className="btn-danger"
                              aria-label={`${task.title} を削除`}
                            >
                              削除
                            </button>
                          </form>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
