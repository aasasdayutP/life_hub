"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Motif, { type MotifName } from "@/components/Motif";

type JobItem = {
  job_id: number;
  job_uuid: string;
  job_name: string;
  description: string | null;
  due_date: string | null;
  notify_at: string | null;
  completed_at: string | null;
  job_status: {
    status_name: string;
  };
};

export default function JobsClient() {
  const router = useRouter();

  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadJobs() {
      try {
        setIsLoading(true);
        setErrorMessage("");

        const response = await fetch("/api/jobs", {
          method: "GET",
          cache: "no-store",
        });

        if (response.status === 401) {
          router.replace("/login");
          return;
        }

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "โหลดงานไม่สำเร็จ");
        }

        if (!cancelled) {
          setJobs(result.data.jobs || []);
        }
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof Error ? error.message : "โหลดงานไม่สำเร็จ"
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadJobs();

    return () => {
      cancelled = true;
    };
  }, [router]);

  const today = getTodayRange();

  const pendingCount = jobs.filter(
    (job) => job.job_status.status_name.toLowerCase() === "pending"
  ).length;

  const dueTodayCount = jobs.filter((job) => {
    if (!job.due_date) return false;

    const dueDate = new Date(job.due_date);
    return dueDate >= today.start && dueDate < today.end;
  }).length;

  const completedCount = jobs.filter((job) => job.completed_at !== null).length;

  const total = pendingCount + completedCount;
  const dailyGoal =
    total === 0 ? 0 : Math.round((completedCount / total) * 100);

  return (
    <div className="mx-auto w-full max-w-[1400px] p-4 lg:p-8">
      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h1 className="font-display text-2xl text-ink lg:text-3xl">
              To-Do List
            </h1>
            <p className="mt-2 text-muted">
              Manage your daily tasks and priorities.
            </p>
          </div>

          <Link
            href="/jobs/new"
            prefetch={false}
            className="hidden items-center gap-2 bg-forest px-4 py-2 font-semibold text-white transition-colors hover:bg-forest-dark lg:flex"
          >
            + New Task
          </Link>
        </div>

        <div className="mb-10 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
          <SummaryCard
            title="Pending"
            value={pendingCount}
            icon="clock"
            tone="orange"
          />
          <SummaryCard
            title="Due Today"
            value={dueTodayCount}
            icon="calendar"
            tone="blue"
          />
          <SummaryCard
            title="Completed"
            value={completedCount}
            icon="tasks"
            tone="emerald"
          />

          <div className="relative flex flex-col justify-between overflow-hidden bg-ink p-5 text-white lg:p-6">
            <div>
              <span className="text-sm font-medium text-white/75">
                Daily Goal
              </span>
              <div className="mt-1 text-3xl font-bold">{dailyGoal}%</div>
            </div>

            <div className="mt-4">
              <div className="h-2 w-full rounded-full bg-white/20">
                <div
                  className="h-2 rounded-full bg-sun"
                  style={{ width: `${dailyGoal}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {errorMessage ? (
          <div className="mb-6 border border-danger/20 bg-danger-soft p-5 text-sm font-semibold text-danger">
            {errorMessage}
          </div>
        ) : null}

        {isLoading ? (
          <JobsSkeleton />
        ) : jobs.length === 0 ? (
          <div className="border border-dashed border-line bg-surface p-10 text-center">
            <p className="text-lg font-bold text-ink">ยังไม่มีงาน</p>
            <p className="mt-2 text-sm text-muted">
              เริ่มจากสร้าง task แรกก่อน
            </p>

            <Link
              href="/jobs/new"
              prefetch={false}
              className="mt-5 inline-flex bg-forest px-5 py-3 text-sm font-bold text-white hover:bg-forest-dark"
            >
              + New Task
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <section className="space-y-6 lg:col-span-2">
              <div className="flex items-center justify-between">
                <h2 className="font-display flex items-center gap-2 text-xl text-ink">
                  Today&apos;s Focus
                </h2>
              </div>

              <div className="space-y-3">
                {jobs.map((job) => (
                  <Link
                    key={job.job_id}
                    href={`/jobs/${job.job_uuid}`}
                    prefetch={false}
                    className="group flex cursor-pointer items-start gap-4 border border-line bg-surface p-4 transition-all hover:border-ink lg:p-5"
                  >
                    <input
                      type="checkbox"
                      className="mt-1 h-5 w-5 flex-shrink-0 cursor-pointer rounded border-2 border-line text-forest transition-all focus:ring-forest"
                      defaultChecked={job.completed_at !== null}
                      readOnly
                    />

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-lg font-semibold text-ink transition-colors group-hover:text-forest">
                        {job.job_name}
                      </p>

                      <p className="mt-0.5 truncate text-sm text-muted">
                        {job.description || "ไม่มีรายละเอียดสั้น"}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className="bg-forest-soft px-2.5 py-1 text-xs font-medium text-forest">
                          {job.job_status.status_name}
                        </span>

                        <span className="bg-canvas px-2.5 py-1 text-xs font-medium text-muted">
                          <Motif name="clock" className="mr-1.5 inline h-3 w-3" />
                          {formatDate(job.due_date)}
                        </span>

                        {job.notify_at ? (
                          <span className="bg-indigo-soft px-2.5 py-1 text-xs font-medium text-indigo">
                            <Motif name="bell" className="mr-1.5 inline h-3 w-3" />
                            {formatDate(job.notify_at)}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>

            <aside className="space-y-6">
              <h2 className="font-display text-xl text-ink">Filters</h2>

              <div className="border border-line bg-surface p-5">
                <ul className="space-y-2">
                  <li>
                    <button className="flex w-full items-center justify-between bg-forest-soft p-2 font-medium text-forest">
                      <span>My Day</span>
                      <span>{dueTodayCount}</span>
                    </button>
                  </li>
                  <li>
                    <button className="flex w-full items-center justify-between p-2 text-muted hover:bg-canvas hover:text-ink">
                      <span>Important</span>
                      <span>0</span>
                    </button>
                  </li>
                  <li>
                    <button className="flex w-full items-center justify-between p-2 text-muted hover:bg-canvas hover:text-ink">
                      <span>Planned</span>
                      <span>{jobs.length}</span>
                    </button>
                  </li>
                </ul>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryCard({
  title,
  value,
  icon,
  tone,
}: {
  title: string;
  value: number;
  icon: MotifName;
  tone: "orange" | "blue" | "emerald";
}) {
  const toneClass = {
    orange: "bg-sun text-ink",
    blue: "bg-indigo text-white",
    emerald: "bg-forest text-white",
  }[tone];

  return (
    <div className="group flex flex-col border border-line bg-surface p-5 transition-all lg:p-6">
      <div
        className={`mb-4 flex h-12 w-12 items-center justify-center text-2xl transition-transform group-hover:scale-110 ${toneClass}`}
      >
        <Motif name={icon} className="h-6 w-6" />
      </div>
      <span className="text-sm font-medium text-muted">{title}</span>
      <div className="mt-1 text-3xl font-bold text-ink">{value}</div>
    </div>
  );
}

function JobsSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="border border-line bg-surface p-5"
        >
          <div className="h-5 w-2/3 animate-pulse rounded bg-line" />
          <div className="mt-3 h-4 w-1/2 animate-pulse rounded bg-canvas" />
        </div>
      ))}
    </div>
  );
}

function getTodayRange() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(end.getDate() + 1);

  return { start, end };
}

function formatDate(value: string | null) {
  if (!value) return "No due date";

  return new Intl.DateTimeFormat("th-TH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Bangkok",
  }).format(new Date(value));
}