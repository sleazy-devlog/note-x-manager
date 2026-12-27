// ダッシュボードの骨格。データは仮データで、DB接続後にPrismaから取得する。

type Medium = "note" | "X";
type Status = "ネタ" | "下書き" | "確認待ち" | "投稿済み";

type Task = {
  id: string;
  title: string;
  medium: Medium;
  status: Status;
  checksDone: number;
  checksTotal: number;
  dueDate?: string;
  publishedUrl?: string;
  latestPv?: number;
};

const STATUSES: Status[] = ["ネタ", "下書き", "確認待ち", "投稿済み"];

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
    checksDone: 3,
    checksTotal: 5,
  },
  {
    id: "3",
    title: "クラウドとは？他人のサーバーを借りるってどういうこと？",
    medium: "note",
    status: "ネタ",
    checksDone: 0,
    checksTotal: 5,
  },
  {
    id: "4",
    title: "技術トレンド投稿（候補から選択）",
    medium: "X",
    status: "確認待ち",
    checksDone: 2,
    checksTotal: 5,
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

export default function DashboardPage() {
  const nextTask = SAMPLE_TASKS.find((t) => t.status === "確認待ち");

  return (
    <div>
      <section className="next-action">
        <h2>次にやること</h2>
        {nextTask ? (
          <p>
            「{nextTask.title}」の候補を選んで投稿する
            （チェック {nextTask.checksDone}/{nextTask.checksTotal}）
          </p>
        ) : (
          <p>確認待ちのタスクはありません</p>
        )}
      </section>

      {STATUSES.map((status) => {
        const tasks = SAMPLE_TASKS.filter((t) => t.status === status);
        return (
          <section key={status} className="status-section">
            <h2>
              <span className={statusClass(status)}>{status}</span>
              <span className="count">{tasks.length}件</span>
            </h2>
            {tasks.length === 0 ? (
              <p className="empty">タスクはありません</p>
            ) : (
              <ul className="task-list">
                {tasks.map((task) => (
                  <li key={task.id} className="task-card">
                    <span className="medium">{task.medium}</span>
                    <span className="task-title">{task.title}</span>
                    <span className="checks">
                      チェック {task.checksDone}/{task.checksTotal}
                    </span>
                    {task.dueDate && (
                      <span className="due">期限 {task.dueDate}</span>
                    )}
                    {task.publishedUrl && (
                      <a
                        className="published-link"
                        href={task.publishedUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        投稿を開く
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
  );
}
