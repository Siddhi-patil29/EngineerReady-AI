export default function DashboardLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-28 rounded-2xl border border-slate-200 bg-white p-6" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-28 rounded-xl border border-slate-200 bg-white"
          />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 h-80 rounded-xl border border-slate-200 bg-white" />
        <div className="lg:col-span-5 h-80 rounded-xl border border-slate-200 bg-white" />
      </div>
    </div>
  );
}
