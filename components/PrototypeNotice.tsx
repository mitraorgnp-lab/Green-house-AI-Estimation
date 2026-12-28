import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function PrototypeNotice({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl py-10 px-5">
      <section className="rounded-[1.75rem] border border-[#e3d2a3] bg-[#fbf6e7] p-7 text-[#4a3812] shadow-sm sm:p-9">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#8a6820]">
          AAGAMI Workspace Notice
        </p>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#153d2b]">
          {title}
        </h1>
        <p className="mt-4 text-sm leading-7 text-[#5b4a24]">{children}</p>
        <p className="mt-4 border-t border-[#e9dbb5] pt-4 text-xs leading-6 text-[#7c6634]">
          This preview does not create or store customer records until the database connection is active.
        </p>
        <div className="mt-6">
          <Link
            href="/workspace"
            className="inline-flex items-center gap-2 rounded-full bg-[#153d2b] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#287a50]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Orders
          </Link>
        </div>
      </section>
    </div>
  );
}
