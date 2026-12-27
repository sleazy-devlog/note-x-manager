// ダッシュボード。データは仮データで、DB接続後にPrismaから取得する。

type Medium = "note" | "X";
type Status = "ネタ" | "下書き" | "確認待ち" | "投稿済み";

type Task = {
  id: string;
  title: string;
  medium: Medium;
  status: Status;
  checksDone: number;
  checksTotal: number;
  dueLabel?: string;
  publishedUrl?: string;
  metricsLabel?: string;
};

const STATUSES: { name: Status; icon: string; hint: string }[] = [
  { name: "ネタ", icon: "💡", hint: "これから書く" },
  { name: "下書き", icon: "✏️", hint: "執筆中" },
  { name: "確認待ち", icon: "👀", hint: "あなたの確認待ち" },
  { name: "投稿済み", icon: "🎉", hint: "公開済み" },
];

// TODO: DB接続後、prisma.task.findMany() に置き換える
const SAMPLE_TASKS: Task[] = [
  {
    id: "1",
    title: "APIとは？レストランの注文で考えると一瞬でわかる",
    medium: "note",
    status: "投稿済み",
    checksDone: 5,
    checksTotal: 5,
    publishedUrl: "https://note.com/slow_and_easy00/n/n3a5d212c57ff",
  },
  {
    id: "2",
    title: "サーバーとは？スマホとの違いで考えると一瞬でわかる",
    medium: "note",
    status: "下書き",
    checksDone: 4,
    checksTotal: 5,
    dueLabel: "月曜 20:00 投稿予定",
  },
  {
    id: "3",
    title: "クラウドとは？他人のサーバーを借りるってどういうこと？",
    medium: "note",
    status: "下書き",
    checksDone: 4,
    checksTotal: 5,
    dueLabel: "水曜 20:00 投稿予定",
  },
  {
    id: "4",
    title: "REST APIとは？URLと動詞でお願いする約束",
    medium: "note",
    status: "下書き",
    checksDone: 4,
    checksTotal: 5,
    dueLabel: "金曜 20:00 投稿予定",
  },
  {
    id: "5",
    title: "JSONとは？データの受け渡しメモ",
    medium: "note",
    status: "ネタ",
    checksDone: 0,
    checksTotal: 5,
  },
  {
    id: "6",
    title: "技術トレンド投稿（候補から選択）",
    medium: "X",
    status: "確認待ち",
    checksDone: 2,
    checksTotal: 5,
    dueLabel: "毎朝 候補提示",
  },
];

function statusClass(status: Status): string {
  switch (status) {
    case "ネタ":
      return "badge badge-idea";
    case "下書き":
      return "badge badge-draft";
    case "確認待ち":
      return "badge badge-review";
    case "投稿済み":
      return "badge badge-published";
  }
}

function MediumLabel({ medium }: { medium: Medium }) {
  return medium === "note" ? (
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

export default function DashboardPage() {
  const nextTask = SAMPLE_TASKS.find((t) => t.status === "確認待ち");
  const publishedCount = SAMPLE_TASKS.filter(
    (t) => t.status === "投稿済み",
  ).length;
  const activeCount = SAMPLE_TASKS.length - publishedCount;

  return (
    <div>
      <section className="hero">
        <div className="hero-main">
          <p className="hero-label">⭐ 次にやること</p>
          {nextTask ? (
            <>
              <h2 className="hero-title">
                「{nextTask.title}」の候補を選んで投稿する
              </h2>
              <ProgressBar
                done={nextTask.checksDone}
                total={nextTask.checksTotal}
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

      <div className="board">
        {STATUSES.map(({ name: status, icon, hint }) => {
          const tasks = SAMPLE_TASKS.filter((t) => t.status === status);
          return (
            <section key={status} className="column">
              <h2 className="column-head">
                <span className={statusClass(status)}>
                  {icon} {status}
                </span>
                <span className="count">{tasks.length}件</span>
              </h2>
              <p className="column-hint">{hint}</p>
              {tasks.length === 0 ? (
                <p className="empty">タスクはありません</p>
              ) : (
                <ul className="task-list">
                  {tasks.map((task) => (
                    <li key={task.id} className="task-card">
                      <div className="task-top">
                        <MediumLabel medium={task.medium} />
                        {task.dueLabel && (
                          <span className="due">🗓 {task.dueLabel}</span>
                        )}
                      </div>
                      <p className="task-title">{task.title}</p>
                      <ProgressBar
                        done={task.checksDone}
                        total={task.checksTotal}
                      />
                      {task.metricsLabel && (
                        <p className="metrics">📊 {task.metricsLabel}</p>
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
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
