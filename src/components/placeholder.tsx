export function Placeholder({ title }: { title: string }) {
  return (
    <div className="flex h-full min-h-[60vh] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white text-center">
      <p className="text-4xl">🚧</p>
      <h2 className="mt-4 text-xl font-semibold text-slate-700">{title}</h2>
      <p className="mt-2 text-sm text-slate-400">Đang phát triển</p>
    </div>
  );
}
