export default function Loading() {
  return (
    <main aria-busy="true" aria-label="페이지 불러오는 중" className="mx-auto min-h-[70vh] max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <p role="status" className="text-sm font-medium text-rose-600">화면을 불러오는 중입니다…</p>
      <div aria-hidden="true" className="space-y-6 motion-safe:animate-pulse">
        <div className="h-9 w-2/3 rounded-xl bg-rose-100" />
        <div className="h-5 w-full max-w-xl rounded bg-slate-100" />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map(key => <div key={key} className="h-80 rounded-2xl bg-rose-50 ring-1 ring-rose-100" />)}
        </div>
      </div>
    </main>
  );
}
