"use client";
import { useState } from "react";
import { fmtClock } from "@/lib/format";
import { parseLengthInput } from "@/lib/playlistReport";

interface Row { title: string; artist: string; durationSec?: number }

/**
 * Type each song's length from the music service next to its name (the names are filled in, in ride order). Typing "3:26" or
 * "3.26" both work, and pasting a column of lengths into the first box spreads them down the list. A pasted agent reply still works too.
 */
export default function ReportDialog({ songs, onApply, onLengths, onClose }: {
  songs: Row[]; onApply: (text: string) => string | null; onLengths: (pairs: [number, number][]) => string | null; onClose: () => void;
}) {
  const [vals, setVals] = useState<string[]>(() => songs.map((s) => (s.durationSec ? fmtClock(s.durationSec) : "")));
  const [text, setText] = useState("");
  const [reply, setReply] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const set = (i: number, v: string) => { setVals((a) => a.map((x, j) => (j === i ? v : x))); setErr(null); };
  const spread = (i: number, pasted: string) => {
    const parts = pasted.split(/\r?\n|\t/).map((s) => s.trim()).filter(Boolean);
    if (parts.length < 2) return false;
    setVals((a) => a.map((x, j) => (j >= i && j - i < parts.length ? parts[j - i] : x)));
    setErr(null);
    return true;
  };
  const bad = vals.map((v) => !!v.trim() && parseLengthInput(v) === null);
  const entered = vals.filter((v) => v.trim()).length;
  const apply = () => {
    if (bad.some(Boolean)) { setErr("Some lengths aren't readable. Use minutes and seconds, like 3:26."); return; }
    const pairs: [number, number][] = [];
    vals.forEach((v, i) => { const s = parseLengthInput(v); if (s !== null && s !== songs[i].durationSec) pairs.push([i, s]); });
    if (!pairs.length) { onClose(); return; } // nothing differs from the lengths already in the ride
    setErr(onLengths(pairs));
  };
  const btn = "h-11 rounded-full px-6 text-[14px] font-medium disabled:opacity-40";
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60" role="dialog" aria-label="Apply playlist lengths">
      <div className="flex max-h-[92%] w-[640px] max-w-[92%] flex-col gap-3 rounded-[22px] border-2 border-line bg-ground p-6">
        <span className="text-[22px] font-light">Apply playlist lengths</span>
        {reply ? (
          <>
            <span className="text-[14px] font-light text-mist">Paste a reply with lines like &quot;Artist - Title: 3:46&quot;.</span>
            <textarea value={text} onChange={(e) => { setText(e.target.value); setErr(null); }} autoFocus rows={8} aria-label="Agent reply"
              placeholder={"Warren G - Regulate: 4:11\nSnoop Dogg - Gin and Juice: 3:32"}
              className="w-full resize-none rounded-[12px] border-2 border-line bg-tile p-3 text-[14px] text-ink outline-none focus:border-ice" />
          </>
        ) : (
          <>
            <span className="text-[14px] font-light text-mist">The boxes start with the lengths we already have, which are usually right. Check them against your music service and change only the ones that differ, like 3:26. You can paste a column of lengths into the first box.</span>
            <div className="flex min-h-0 flex-col gap-1 overflow-y-auto pr-1" aria-label="Song lengths">
              {songs.map((s, i) => (
                <label key={i} className="flex items-center gap-3 rounded-[10px] bg-tile px-3 py-1">
                  <span className="w-5 flex-none text-center text-[14px] text-mist">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-[14px] text-ink">{s.title} <span className="text-mist">· {s.artist}</span></span>
                                    <input value={vals[i]} onChange={(e) => set(i, e.target.value)} onPaste={(e) => { if (spread(i, e.clipboardData.getData("text"))) e.preventDefault(); }}
                    inputMode="decimal" placeholder="m:ss" aria-label={`Length of ${s.title}`} autoFocus={i === 0}
                    className={`h-9 w-[84px] flex-none rounded-[8px] border-2 bg-ground px-2 text-center text-[14px] text-ink outline-none focus:border-ice ${bad[i] ? "border-ice" : "border-line"}`} />
                </label>
              ))}
            </div>
          </>
        )}
        {err && <p className="m-0 text-[14px] text-ice" role="alert">{err}</p>}
        <div className="flex items-center gap-3">
          {reply
            ? <button onClick={() => setErr(onApply(text))} disabled={!text.trim()} className={`${btn} bg-ice text-ground`}>Apply lengths</button>
            : <button onClick={apply} disabled={!entered} className={`${btn} bg-ice text-ground`}>Apply lengths</button>}
          <button onClick={() => { setReply(!reply); setErr(null); }} className="text-[14px] text-mist underline underline-offset-4">{reply ? "Type lengths instead" : "Paste an agent reply instead"}</button>
          <button onClick={onClose} className="ml-auto h-11 rounded-full border-2 border-line px-6 text-[14px] text-ink">Cancel</button>
        </div>
      </div>
    </div>
  );
}
