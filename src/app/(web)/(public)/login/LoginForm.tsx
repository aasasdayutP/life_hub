"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

type ApiResponse = {
  success?: boolean;
  message?: string;
};

export default function LoginForm() {
  const router = useRouter();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) return;

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          identifier,
          password,
          remember_me: rememberMe,
        }),
      });

      const apiResponse = await readApiResponse(response);

      if (!response.ok || apiResponse?.success === false) {
        setErrorMessage(
          apiResponse?.message ?? getDefaultErrorMessage(response.status)
        );
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch {
      setErrorMessage("เข้าสู่ระบบไม่สำเร็จ ลองใหม่อีกครั้ง");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      {errorMessage ? (
        <div className="border border-danger/20 bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
          {errorMessage}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-5">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-ink">
              Username or email
            </label>
            <input
              name="identifier"
              type="text"
              required
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              className="w-full border border-line bg-canvas px-4 py-3 text-ink outline-none transition-all focus:border-transparent focus:bg-surface focus:ring-2 focus:ring-forest"
              placeholder="username or you@example.com"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-ink">
              Password
            </label>
            <input
              name="password"
              type="password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              className="w-full border border-line bg-canvas px-4 py-3 text-ink outline-none transition-all focus:border-transparent focus:bg-surface focus:ring-2 focus:ring-forest"
              placeholder="••••••••"
            />
          </div>

          <label className="flex w-fit cursor-pointer items-center gap-2 text-sm text-muted">
            <input
              name="remember_me"
              type="checkbox"
              checked={rememberMe}
              onChange={(event) => setRememberMe(event.target.checked)}
              className="h-4 w-4 rounded border-line"
            />
            Remember me
          </label>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex w-full items-center justify-center gap-2 border border-transparent bg-forest px-4 py-3.5 text-sm font-bold text-white transition-all hover:bg-forest-dark active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSubmitting ? "Signing in..." : "Sign in →"}
        </button>
      </form>

      <p className="text-center text-sm text-muted">
        ยังไม่มีบัญชี?{" "}
        <Link
          href="/register"
          className="font-semibold text-forest hover:text-forest-dark"
        >
          Register
        </Link>
      </p>
    </>
  );
}

async function readApiResponse(response: Response): Promise<ApiResponse | null> {
  const contentType = response.headers.get("content-type") ?? "";

  if (!contentType.includes("application/json")) {
    return null;
  }

  try {
    const payload: unknown = await response.json();

    if (!payload || typeof payload !== "object") {
      return null;
    }

    const body = payload as {
      success?: unknown;
      message?: unknown;
    };

    return {
      success: typeof body.success === "boolean" ? body.success : undefined,
      message: typeof body.message === "string" ? body.message : undefined,
    };
  } catch {
    return null;
  }
}

function getDefaultErrorMessage(status: number) {
  if (status === 400) {
    return "กรอก Username หรืออีเมล และรหัสผ่าน";
  }

  if (status === 401) {
    return "Username อีเมล หรือรหัสผ่านไม่ถูกต้อง";
  }

  return "เข้าสู่ระบบไม่สำเร็จ ลองใหม่อีกครั้ง";
}
