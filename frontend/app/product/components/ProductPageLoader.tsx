"use client";

function SkeletonBox({ className = "" }: { className?: string }) {
  return (
    <div
      className={`relative overflow-hidden bg-slate-900/[0.045] before:absolute before:inset-0 before:-translate-x-full before:animate-[loaderShimmer_1.45s_infinite] before:bg-gradient-to-r before:from-transparent before:via-white/80 before:to-transparent ${className}`}
    />
  );
}

export default function ProductPageLoader() {
  return (
    <div className="grid gap-5 md:gap-8">
      <style jsx>{`
        @keyframes loaderShimmer {
          100% {
            transform: translateX(100%);
          }
        }
      `}</style>

      <div className="md:hidden px-3">
        <div className="overflow-hidden rounded-[16px] border border-slate-100 bg-white shadow-sm">
          <SkeletonBox className="h-[65svh] min-h-[420px] w-full" />
        </div>
        <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-slate-100">
          <SkeletonBox className="h-full w-1/3 rounded-full" />
        </div>
      </div>

      <div className="grid items-start gap-4 rounded-[8px] bg-[#fbfcf6] md:grid-cols-[minmax(0,1.08fr)_minmax(380px,0.78fr)] md:gap-6 md:p-4">
        <div className="hidden gap-4 md:sticky md:top-24 md:flex">
          <div className="grid shrink-0 gap-2.5">
            {Array.from({ length: 4 }).map((_, index) => (
              <SkeletonBox
                key={index}
                className="h-20 w-16 rounded-[12px] border border-slate-200 bg-white"
              />
            ))}
          </div>
          <SkeletonBox className="h-[460px] flex-1 rounded-[20px] border border-slate-100 bg-white shadow-sm" />
        </div>

        <aside className="md:sticky md:top-24">
          <div className="mx-3 grid gap-4 rounded-[28px] border border-slate-200 bg-white p-5 shadow-[0_24px_80px_rgba(15,23,42,0.08)] md:mx-0 md:p-7">
            <div className="hidden items-center gap-2 md:flex">
              <SkeletonBox className="h-3 w-16 rounded-full" />
              <SkeletonBox className="h-3 w-3 rounded-full" />
              <SkeletonBox className="h-3 w-24 rounded-full" />
            </div>

            <div className="rounded-[24px] border border-slate-100 bg-slate-50 p-6">
              <div className="grid gap-3">
                <SkeletonBox className="h-9 w-4/5 rounded-[8px]" />
                <div className="flex flex-wrap items-end gap-3">
                  <SkeletonBox className="h-11 w-28 rounded-[8px]" />
                  <SkeletonBox className="h-6 w-20 rounded-[8px]" />
                  <SkeletonBox className="h-9 w-28 rounded-full" />
                </div>
                <SkeletonBox className="h-4 w-40 rounded-[6px]" />
              </div>
            </div>

            <div className="flex items-center gap-2">
              {Array.from({ length: 5 }).map((_, index) => (
                <SkeletonBox key={index} className="h-6 w-6 rounded-full" />
              ))}
              <SkeletonBox className="h-4 w-28 rounded-[6px]" />
            </div>

            <SkeletonBox className="h-14 rounded-[14px]" />

            <div className="grid gap-3 border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <SkeletonBox className="h-6 w-36 rounded-[7px]" />
                  <SkeletonBox className="mt-2 h-4 w-56 rounded-[6px]" />
                </div>
                <SkeletonBox className="h-5 w-5 rounded-full" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="grid gap-2 rounded-[12px] border border-slate-100 p-3">
                    <SkeletonBox className="h-3 w-20 rounded-[5px]" />
                    <SkeletonBox className="h-5 w-24 rounded-[6px]" />
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-2 rounded-[14px] border border-slate-100 p-4">
              <SkeletonBox className="h-5 w-28 rounded-[6px]" />
              <SkeletonBox className="h-3 w-full rounded-[5px]" />
              <SkeletonBox className="h-3 w-[92%] rounded-[5px]" />
              <SkeletonBox className="h-3 w-[76%] rounded-[5px]" />
            </div>
          </div>
        </aside>
      </div>

      <section className="mx-auto w-full max-w-6xl px-3 md:px-0">
        <SkeletonBox className="aspect-video rounded-[8px] border border-slate-200 bg-black/10" />
      </section>

      <section className="grid gap-4 px-4 md:px-0">
        <div className="flex items-center justify-between">
          <SkeletonBox className="h-6 w-28 rounded-[6px]" />
          <SkeletonBox className="h-10 w-32 rounded-[8px]" />
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="rounded-[6px] border border-slate-200 bg-white p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <SkeletonBox className="h-4 w-28 rounded-[5px]" />
                <SkeletonBox className="h-7 w-12 rounded-[5px]" />
              </div>
              <div className="mt-4 grid gap-2">
                <SkeletonBox className="h-4 w-full rounded-[5px]" />
                <SkeletonBox className="h-4 w-4/5 rounded-[5px]" />
                <SkeletonBox className="h-3 w-1/2 rounded-[5px]" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
