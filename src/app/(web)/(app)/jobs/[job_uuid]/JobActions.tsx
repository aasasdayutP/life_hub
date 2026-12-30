"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

type JobActionsProps = {
  jobUuid: string;
  statusName: string;
};

type Action = "completed" | "cancelled" | "delete";

export default function JobActions({ jobUuid, statusName }: JobActionsProps) {
  const router = useRouter();

  const [pendingAction, setPendingAction] = useState<Action | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isRefreshing, startTransition] = useTransition();

  const currentStatus = statusName.toLowerCase();
  const isBusy = pendingAction !== null || isRefreshing;

  async function runAction(action: Action) {
    if (isBusy) return;

    if (action === "delete" && !window.confirm("ลบงานนี้ใช่ไหม?")) return;

    setPendingAction(action);
    setErrorMessage("");

    try {
      const response = await fetch(
        `/api/jobs/${jobUuid}`,
        action === "delete"
          ? { method: "DELETE" }
          : {
              method: "PATCH",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ status_name: action }),
            }
      );

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        setErrorMessage(result.message || "ทำรายการไม่สำเร็จ");
        return;
      }

      startTransition(() => {
        if (action === "delete") {
          router.replace("/jobs");
        } else {
          router.refresh();
        }
      });
    } catch {
      setErrorMessage("เกิดข้อผิดพลาด ลองใหม่อีกครั้ง");
    } finally {
      setPendingAction(null);
    }
  }

  return (
    <div className="mt-8 border-t border-line pt-6">
      {errorMessage ? (
        <p
          role="alert"
          className="mb-4 border border-danger/20 bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
        >
          {errorMessage}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => runAction("completed")}
          disabled={isBusy || currentStatus === "completed"}
          className="bg-forest px-4 py-2 text-sm font-bold text-white hover:bg-forest-dark disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pendingAction === "completed" ? "Saving..." : "Mark Completed"}
        </button>

        <button
          type="button"
          onClick={() => runAction("cancelled")}
          disabled={isBusy || currentStatus === "cancelled"}
          className="bg-canvas px-4 py-2 text-sm font-bold text-ink hover:bg-line disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pendingAction === "cancelled" ? "Saving..." : "Cancel Job"}
        </button>

        <button
          type="button"
          onClick={() => runAction("delete")}
          disabled={isBusy}
          className="bg-danger-soft px-4 py-2 text-sm font-bold text-danger hover:bg-danger hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pendingAction === "delete" ? "Deleting..." : "Delete"}
        </button>
      </div>
    </div>
  );
}
