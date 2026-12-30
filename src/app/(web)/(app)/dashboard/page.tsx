import Link from "next/link";
import { requireUser } from "@/lib/auth";
import Motif from "@/components/Motif";

export default async function DashboardPage() {
  const user = await requireUser();

  return (
    <div className="mx-auto w-full max-w-[1400px] p-4 lg:p-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 border border-line bg-surface p-6">
          <p className="text-sm font-medium text-forest">Life Hub</p>
          <h1 className="font-display mt-2 text-3xl">
            Welcome, {user.display_name}
          </h1>
          <p className="mt-2 text-muted">
            เข้าระบบสำเร็จแล้ว เดี๋ยวค่อยเอา Dashboard module grid มาใส่ตรงนี้
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          <section className="border border-line bg-surface p-6">
            <div className="-mx-6 -mt-6 mb-6 flex h-44 items-center justify-center bg-indigo text-ink">
              <Motif name="tasks" className="h-24 w-24" strokeWidth={3} />
            </div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg text-ink">Tasks</h2>
              <Link
                href="/jobs" prefetch={false}
                className="text-sm font-semibold text-forest hover:text-forest-dark"
              >
                Go to App
              </Link>
            </div>

            <p className="text-sm text-muted">
              โมดูล To-do list จะต่อ DB จริงตรงนี้
            </p>

            <Link
              href="/jobs/new" prefetch={false}
              className="mt-5 inline-flex bg-forest px-4 py-2 text-sm font-bold text-white hover:bg-forest-dark"
            >
              + Add Task
            </Link>
          </section>

          <section className="border border-line bg-surface p-6">
            <div className="-mx-6 -mt-6 mb-6 flex h-44 items-center justify-center bg-sand text-ink">
              <Motif name="drink" className="h-24 w-24" strokeWidth={3} />
            </div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg text-ink">Drink Log</h2>
              <Link
                href="/drinks" prefetch={false}
                className="text-sm font-semibold text-forest hover:text-forest-dark"
              >
                Go to App
              </Link>
            </div>

            <p className="text-sm text-muted">
              จดเครื่องดื่มที่เคยลอง ให้ดาว แล้วจัด tier
            </p>
          </section>

          <section className="border border-line bg-surface p-6">
            <div className="-mx-6 -mt-6 mb-6 flex h-44 items-center justify-center bg-sun text-ink">
              <Motif name="wallet" className="h-24 w-24" strokeWidth={3} />
            </div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg text-ink">Wallet</h2>
              <Link
                href="/wallet" prefetch={false}
                className="text-sm font-semibold text-forest hover:text-forest-dark"
              >
                Go to App
              </Link>
            </div>

            <p className="text-sm text-muted">
              จดรายรับรายจ่าย ดูสรุปแต่ละเดือน
            </p>
          </section>

          <section className="border border-line bg-surface p-6">
            <div className="-mx-6 -mt-6 mb-6 flex h-44 items-center justify-center bg-plum text-ink">
              <Motif name="habits" className="h-24 w-24" strokeWidth={3} />
            </div>
            <h2 className="font-display text-lg text-ink">Habits</h2>
            <p className="mt-2 text-sm text-muted">Coming soon</p>
          </section>
        </div>
      </div>
    </div>
  );
}