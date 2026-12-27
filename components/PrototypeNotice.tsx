export function PrototypeNotice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-3xl rounded-2xl border border-amber-300 bg-amber-50 p-6 text-amber-950 shadow-sm">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-amber-700">AAGAMI prototype</p>
      <h1 className="mt-2 text-xl font-bold">{title}</h1>
      <p className="mt-3 text-sm leading-6 text-amber-900">{children}</p>
      <p className="mt-4 text-xs text-amber-800">
        This preview does not create or store customer records. Connect and verify the production database before using live quotations.
      </p>
    </section>
  );
}
