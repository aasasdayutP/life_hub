import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isUuid } from "@/lib/request";
import JobActions from "./JobActions";

type JobDetailPageProps = {
  params: Promise<{
    job_uuid: string;
  }>;
};

export default async function JobDetailPage({ params }: JobDetailPageProps) {
  const user = await requireUser();
  const { job_uuid } = await params;

  if (!isUuid(job_uuid)) {
    notFound();
  }

  const job = await prisma.jobs.findFirst({
    where: {
      job_uuid,
      user_id: user.user_id,
      deleted_at: null,
    },
    include: {
      job_status: true,
    },
  });

  if (!job) {
    notFound();
  }

  return (
    <div className="mx-auto w-full max-w-[1400px] p-4 lg:p-8">
      <div className="mx-auto w-full max-w-3xl">
        <div className="mb-6 flex items-center gap-2 text-sm font-medium text-muted">
          <Link
            href="/jobs"
            className="flex items-center gap-1 transition-colors hover:text-ink"
          >
            ← To-Do List
          </Link>
          <span>/</span>
          <span className="text-forest">Job Detail</span>
        </div>

        <article className="border border-line bg-surface p-6 lg:p-10">
          <div className="mb-8 flex flex-col gap-4 border-b border-line pb-8 md:flex-row md:items-start md:justify-between">
            <div>
              <p className="text-sm font-semibold text-forest">
                Job Detail
              </p>
              <h1 className="font-display mt-2 text-3xl text-ink">
                {job.job_name}
              </h1>
              <p className="mt-2 text-muted">
                {job.description || "ไม่มีรายละเอียดสั้น"}
              </p>
            </div>

            <span className="w-fit rounded-full bg-forest-soft px-3 py-1 text-sm font-semibold text-forest">
              {job.job_status.status_name}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <InfoCard label="Start Date" value={formatDate(job.start_date)} />
            <InfoCard label="Due Date" value={formatDate(job.due_date)} />
            <InfoCard label="Notify At" value={formatDate(job.notify_at)} />
            <InfoCard
              label="Completed At"
              value={formatDate(job.completed_at)}
            />
          </div>

          <section className="mt-8">
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-faint">
              Detail
            </h2>

            <div className="min-h-32 bg-canvas p-5 leading-relaxed text-ink">
              {job.detail || "ยังไม่มีรายละเอียดเพิ่มเติม"}
            </div>
          </section>

          <JobActions
            jobUuid={job.job_uuid}
            statusName={job.job_status.status_name}
          />
        </article>
      </div>
    </div>
  );
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-line bg-canvas p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-faint">
        {label}
      </p>
      <p className="mt-1 font-semibold text-ink">{value}</p>
    </div>
  );
}

function formatDate(date: Date | null) {
  if (!date) return "-";

  return new Intl.DateTimeFormat("th-TH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Bangkok",
  }).format(date);
}