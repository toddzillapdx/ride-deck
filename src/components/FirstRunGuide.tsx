"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { authConfigured } from "@/lib/auth/config";
import { browserClient } from "@/lib/auth/browser";
import { GUIDE_STEPS, guideForced, hasSeenGuide, markGuideSeen, shouldAutoShow, type GuideStep } from "@/lib/firstRun";

const chip = "flex h-[44px] items-center justify-center rounded-full px-5 text-[14px] font-medium";

/** A small picture of the button the step is about, so the rider knows what to look for. */
function Visual({ kind }: { kind: GuideStep["visual"] }) {
  const ice = `${chip} bg-ice text-ground`;
  const line = `${chip} border-2 border-line text-ice`;
  return (
    <div className="flex min-h-[84px] flex-col items-center justify-center gap-2 rounded-[16px] border-2 border-line bg-ground px-3 py-3" aria-hidden="true">
      {kind === "ride" && <div className="flex w-full items-center gap-3 rounded-[14px] border-2 border-line bg-tile px-3 py-2"><span className="min-w-0 flex-1 truncate text-[14px]">Your ride · 30 min</span><span className={ice}>Start</span></div>}
      {kind === "playlist" && <span className={line}>♪ Open playlist</span>}
      {kind === "both" && <div className="flex flex-wrap items-center justify-center gap-2"><span className={line}>▶ Play</span><span className="text-[14px] text-mist">+</span><span className={ice}>Start ride</span></div>}
      {kind === "follow" && <div className="flex items-baseline gap-5"><span className="text-center"><span className="block text-[26px] font-light leading-none">80–90</span><span className="text-[12px] uppercase tracking-[.12em] text-mist">Cadence</span></span><span className="text-center"><span className="block text-[26px] font-light leading-none">5–7</span><span className="text-[12px] uppercase tracking-[.12em] text-mist">Effort</span></span></div>}
    </div>
  );
}

/** The tap-through. `start` skips steps the rider has already done (for example, arriving straight on a ride). */
export default function FirstRunGuide({ start = 0, onClose }: { start?: number; onClose: () => void }) {
  const [i, setI] = useState(Math.min(Math.max(start, 0), GUIDE_STEPS.length - 1));
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const last = i === GUIDE_STEPS.length - 1;
  const first = i === Math.min(Math.max(start, 0), GUIDE_STEPS.length - 1);
  const s = GUIDE_STEPS[i];
  const account = useAccountId();
  const close = () => { if (account !== undefined) markGuideSeen(account); onClose(); };
  if (!mounted) return null;
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-ground/90 p-5" role="dialog" aria-modal="true" aria-label="How RideDeck works">
      <div className="flex max-h-full w-full max-w-[440px] flex-col gap-4 overflow-y-auto rounded-[24px] border-2 border-line bg-tile p-6 text-ink">
        <div className="flex items-center justify-between">
          <span className="text-[14px] font-light text-mist">Step {i + 1} of {GUIDE_STEPS.length}</span>
          <div className="flex gap-1.5" aria-hidden="true">{GUIDE_STEPS.map((_, n) => <span key={n} className={`h-2 w-2 rounded-full ${n === i ? "bg-ice" : "bg-line"}`} />)}</div>
        </div>
        <Visual kind={s.visual} />
        <span className="text-[22px] font-normal leading-snug">{s.title}</span>
        <span className="text-[16px] font-light leading-snug text-mist">{s.body}</span>
        {s.tip && <span className="text-[14px] leading-snug text-ice">Tip: {s.tip}</span>}
        <div className="flex gap-3 pt-1">
          {!first && <button onClick={() => setI(i - 1)} className="h-[52px] flex-1 rounded-full border-2 border-line text-[16px] font-medium text-ink">Back</button>}
          <button onClick={() => (last ? close() : setI(i + 1))} className="h-[52px] flex-[2] rounded-full bg-ice text-[16px] font-medium text-ground">{last ? "Done" : "Next"}</button>
        </div>
        {!last && <button onClick={close} className="self-center text-[14px] text-mist underline underline-offset-4">Skip</button>}
      </div>
    </div>,
    document.body,
  );
}

/** Who is signed in (their id), null when nobody or accounts are off, and undefined until that is known. */
function useAccountId(): string | null | undefined {
  const [id, setId] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    const c = authConfigured() ? browserClient() : null;
    if (!c) { setId(null); return; }
    c.auth.getUser().then(({ data }) => setId(data.user?.id ?? null)).catch(() => setId(null));
  }, []);
  return id;
}

/** Shows the guide by itself, once, to a rider who has not seen it. `page` says where they are, so a rider who arrives straight on a ride starts at "Open the playlist". */
export function GuideAuto({ page, ready = true }: { page: "library" | "ride"; ready?: boolean }) {
  const [open, setOpen] = useState<boolean | null>(null);
  const account = useAccountId();
  useEffect(() => { if (ready && account !== undefined && open === null && shouldAutoShow(hasSeenGuide(account), guideForced(window.location.search))) setOpen(true); }, [ready, account, open]);
  return open ? <FirstRunGuide start={page === "ride" ? 1 : 0} onClose={() => setOpen(false)} /> : null;
}
