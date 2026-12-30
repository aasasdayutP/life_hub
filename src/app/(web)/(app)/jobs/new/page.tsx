"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import Motif from "@/components/Motif";

export default function NewJobPage() {
  const router = useRouter();

  const [jobName, setJobName] = useState("");
  const [description, setDescription] = useState("");
  const [detail, setDetail] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [notifyAt, setNotifyAt] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  function handleCancel() {
    if (window.history.length > 1) {
      router.back();
      return;
    }

    router.push("/jobs");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const cleanJobName = jobName.trim();

    if (!cleanJobName) {
      setErrorMessage("กรอกชื่องานก่อน");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const response = await fetch("/api/jobs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          job_name: cleanJobName,
          description: description.trim() || null,
          detail: detail.trim() || null,
          due_date: toBangkokISOString(dueDate),
          notify_at: toBangkokISOString(notifyAt),
        }),
      });

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        setErrorMessage(result.message || "สร้างงานไม่สำเร็จ");
        return;
      }

      router.push("/jobs");
    } catch (error) {
      console.error("CREATE_JOB_CLIENT_ERROR", error);
      setErrorMessage("เกิดข้อผิดพลาด ลองใหม่อีกครั้ง");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="w-full p-4 lg:p-10">
      <div className="mx-auto w-full max-w-2xl">
        <div className="mb-6 flex items-center gap-2 text-sm font-medium text-muted">
          <button
            type="button"
            onClick={handleCancel}
            className="flex items-center gap-1 transition-colors hover:text-ink"
          >
            ← To-Do List
          </button>
          <span>/</span>
          <span className="text-forest">New Task</span>
        </div>

        <div className="border border-line bg-surface p-6 lg:p-10">
          <h1 className="font-display mb-8 text-2xl text-ink">
            Create New Task
          </h1>

          {errorMessage ? (
            <div className="mb-6 border border-danger/20 bg-danger-soft px-4 py-3 text-sm font-semibold text-danger">
              {errorMessage}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-8">
            <div>
              <input
                type="text"
                value={jobName}
                onChange={(event) => setJobName(event.target.value)}
                className="w-full border-0 border-b-2 border-line bg-transparent px-0 py-3 font-display text-3xl text-ink outline-none transition-all placeholder:text-faint focus:border-forest focus:ring-0"
                placeholder="What needs to be done?"
                autoFocus
              />
            </div>

            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
                <span className="text-lg text-faint">☰</span>
                Description
              </label>

              <input
                type="text"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className="mb-3 w-full border border-line bg-canvas px-4 py-3 text-ink outline-none transition-all focus:border-transparent focus:bg-surface focus:ring-2 focus:ring-forest"
                placeholder="Short description..."
              />

              <textarea
                rows={4}
                value={detail}
                onChange={(event) => setDetail(event.target.value)}
                className="w-full resize-none border border-line bg-canvas px-4 py-3 text-ink outline-none transition-all focus:border-transparent focus:bg-surface focus:ring-2 focus:ring-forest"
                placeholder="Add more details, links, or notes here..."
              />
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
                  <Motif name="calendar" className="h-4 w-4 text-faint" />
                  Due Date
                </label>

                <input
                  type="datetime-local"
                  value={dueDate}
                  onChange={(event) => setDueDate(event.target.value)}
                  className="w-full cursor-pointer border border-line bg-canvas px-4 py-3 text-ink outline-none transition-all focus:border-transparent focus:bg-surface focus:ring-2 focus:ring-forest"
                />
              </div>

              <div>
                <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
                  <Motif name="bell" className="h-4 w-4 text-faint" />
                  Notify At
                </label>

                <input
                  type="datetime-local"
                  value={notifyAt}
                  onChange={(event) => setNotifyAt(event.target.value)}
                  className="w-full cursor-pointer border border-line bg-canvas px-4 py-3 text-ink outline-none transition-all focus:border-transparent focus:bg-surface focus:ring-2 focus:ring-forest"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-line pt-8">
              <button
                type="button"
                onClick={handleCancel}
                className="px-6 py-3 text-sm font-semibold text-muted transition-colors hover:bg-canvas"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex items-center gap-2 bg-forest px-8 py-3 text-sm font-bold text-white transition-all hover:bg-forest-dark active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? "Creating..." : "✓ Create Task"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

function toBangkokISOString(value: string) {
  if (!value) return null;

  return `${value}:00+07:00`;
}