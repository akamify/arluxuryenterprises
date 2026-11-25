"use client";

type Props = {
  steps: string[];
  currentStep: number;
  progressPct: number;
  cancelled: boolean;
  courierName?: string;
  etaDays?: number;
  etaDate?: string;
  statusNote?: string;
  onOpenUpdates: () => void;
};

export default function DeliveryProgress({
  steps,
  currentStep,
  progressPct,
  cancelled,
  courierName,
  etaDays,
  etaDate,
  statusNote,
  onOpenUpdates,
}: Props) {
  const progressColor = cancelled ? "bg-red-600" : "bg-[#1d7d73]";
  const activeDot = cancelled ? "bg-red-600 border-red-600" : "bg-[#1d7d73] border-[#1d7d73]";
  const inactiveDot = cancelled ? "bg-white border-red-300" : "bg-white border-[#b8cdbd]";
  const showEta = !!(courierName || etaDays || etaDate);
  const mobileStepGap = 112;
  const mobileLabelWidth = 96;
  const mobileTrackLength = Math.max(0, (steps.length - 1) * mobileStepGap);
  const mobileTrackWidth = Math.max(mobileTrackLength + mobileLabelWidth, 320);
  const mobileProgressWidth = Math.max(
    0,
    (mobileTrackLength * progressPct) / 100,
  );
  return (
    <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="text-lg font-bold text-[#24322b]">Delivery progress</div>
      <div className="sm:hidden text-xs text-[var(--muted)]">
        Status: {steps[Math.min(currentStep, steps.length - 1)]}
      </div>
      {statusNote && <div className="text-xs text-red-600">{statusNote}</div>}
      {showEta && (
        <div className="text-xs text-[var(--muted)]">
          Delivery service:{" "}
          <span className="text-black">{courierName || "Not assigned"}</span>
          {/* {etaDays ? ` | ETA ${etaDays} days` : ""} */}
          {etaDate ? ` | By ${etaDate}` : ""}
        </div>
      )}
      <div className="grid gap-3">
        <div className="grid gap-3">
          <div className="hidden sm:flex items-center justify-between text-xs text-[var(--muted)]">
            {steps.map((step) => (
              <span key={step} className="text-center w-full">
                {step}
              </span>
            ))}
          </div>
          <div className="hidden sm:block relative h-1 bg-black/10 rounded">
            <div
              className={`absolute left-0 top-0 h-1 rounded ${progressColor}`}
              style={{ width: `${progressPct}%` }}
            />
            <div className="absolute inset-0 flex items-center justify-between">
              {steps.map((step, idx) => {
                const active = idx <= currentStep;
                return (
                  <span
                    key={step}
                    className={`w-3 h-3 rounded-full border ${active ? activeDot : inactiveDot}`}
                  />
                );
              })}
            </div>
          </div>

          <div className="sm:hidden overflow-x-auto overflow-y-hidden pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div
              className="relative min-w-max pt-6"
              style={{ width: `${mobileTrackWidth}px` }}
            >
              <div
                className="absolute top-[31px] h-1 rounded bg-black/10"
                style={{ left: 0, width: `${mobileTrackLength}px` }}
              />
              <div
                className={`absolute left-1 top-[31px] h-1 rounded ${progressColor}`}
                style={{ left: 0, width: `${mobileProgressWidth}px` }}
              />
              <div className="relative min-h-[70px]">
                {steps.map((step, idx) => {
                  const active = idx <= currentStep;
                  const left = idx * mobileStepGap;
                  const isFirst = idx === 0;
                  const isLast = idx === steps.length - 1;
                  return (
                    <div
                      className={`absolute top-0 grid w-24 gap-2 ${
                        isFirst ? "justify-items-start text-left" : isLast ? "justify-items-end text-right" : "justify-items-center text-center"
                      }`}
                      key={step}
                      style={{
                        left: isFirst ? left : isLast ? left - mobileLabelWidth : left - mobileLabelWidth / 2,
                      }}
                    >
                      <span
                        className={`h-3.5 w-3.5 rounded-full border-2 ${active ? activeDot : inactiveDot}`}
                      />
                      <span
                        className={`text-[10px] font-semibold leading-tight ${
                          active ? (cancelled ? "text-red-600" : "text-[#1d7d73]") : "text-[var(--muted)]"
                        }`}
                      >
                        {step}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center pt-5 sm:hidden">
          <button type="button" className="btn btn-ghost px-3 py-2 text-xs w-fit" onClick={onOpenUpdates}>
            See all updates
          </button>
        </div>
      </div>
      {/* {cancelled && <div className="text-xs text-red-600">This order was cancelled.</div>} */}
    </div>
  );
}
