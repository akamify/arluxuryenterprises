import { AlertCircle, Inbox } from "lucide-react";

export function AdminLoadingState({ label = "Loading data..." }: { label?: string }) {
  return (
    <div className="grid min-h-56 place-items-center p-4">
      <div className="w-full max-w-3xl rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <div className="h-4 w-36 animate-pulse rounded-full bg-slate-100" />
            <div className="mt-2 h-3 w-52 animate-pulse rounded-full bg-slate-100" />
          </div>
          <div className="h-10 w-28 animate-pulse rounded-lg bg-slate-100" />
        </div>

        <div className="grid gap-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="grid grid-cols-[40px_1fr_110px] items-center gap-3 rounded-lg border border-slate-100 p-3"
            >
              <div className="h-10 w-10 animate-pulse rounded-lg bg-slate-100" />
              <div className="grid gap-2">
                <div className="h-3 w-2/3 animate-pulse rounded-full bg-slate-100" />
                <div className="h-3 w-1/2 animate-pulse rounded-full bg-slate-100" />
              </div>
              <div className="h-8 animate-pulse rounded-lg bg-slate-100" />
            </div>
          ))}
        </div>

        <p className="mt-4 text-center text-xs font-semibold text-slate-400">
          {label}
        </p>
      </div>
    </div>
  );
}

export function AdminEmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="grid min-h-56 place-items-center px-6 text-center">
      <div>
        <Inbox className="mx-auto text-slate-400" size={28} />
        <h3 className="mt-3 font-semibold text-slate-900">{title}</h3>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>
    </div>
  );
}

export function AdminErrorState({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div className="grid min-h-56 place-items-center px-6 text-center">
      <div>
        <AlertCircle className="mx-auto text-red-500" size={28} />
        <h3 className="mt-3 font-semibold text-slate-900">Unable to load this page</h3>
        <p className="mt-1 text-sm text-slate-500">{message}</p>
        <button className="mt-4 rounded-lg border border-slate-300 px-3 py-2 text-sm" onClick={retry}>
          Try again
        </button>
      </div>
    </div>
  );
}
