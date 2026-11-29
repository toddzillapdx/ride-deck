import { LogoMark, Wordmark } from "@/components/Logo";

export const metadata = { title: "Terms · RideDeck" };

const SECTIONS: [string, string[]][] = [
  ["This is a beta", [
    "RideDeck is in a small private beta. It is offered as it is, and it may change, break or stop at any time. We may end or limit your access.",
  ]],
  ["Your health", [
    "RideDeck gives cadence and effort targets for indoor cycling. It is not medical or coaching advice. Check with a doctor before you start a new exercise routine, and stop if you feel unwell. You ride at your own risk and choose your own effort.",
  ]],
  ["Your music", [
    "RideDeck plays no audio. Playlists open in your own music service, under that service's own terms. You need your own account with it.",
  ]],
  ["Your account", [
    "Keep your sign-in email to yourself and don't share your access. Invitations are personal.",
    "Please don't copy the rides or try to break the app.",
  ]],
  ["What we own", [
    "RideDeck, its rides and its design belong to us. Songs and playlists belong to their owners and services.",
  ]],
  ["Questions", [
    "Email hello@ridedeck.app. How we handle your information is in the Privacy note.",
  ]],
];

/** Plain-language beta terms, open to everyone (signed in or not). */
export default function Terms() {
  return (
    <main className="h-[100dvh] overflow-y-auto bg-ground px-5 text-ink" style={{ paddingTop: "max(28px, env(safe-area-inset-top))", paddingBottom: "max(40px, env(safe-area-inset-bottom))" }}>
      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-6">
        <a href="/" aria-label="RideDeck home" className="flex items-center gap-2"><LogoMark size={30} /><Wordmark size={18} /></a>
        <h1 className="m-0 text-[26px] font-light uppercase" style={{ letterSpacing: ".02em" }}>Terms</h1>
        <p className="m-0 text-[16px] font-light leading-snug text-mist">The short version of the rules for the RideDeck beta. Last updated 29 November 2026.</p>
        {SECTIONS.map(([h, items]) => (
          <section key={h} className="flex flex-col gap-2">
            <h2 className="m-0 text-[18px] font-normal">{h}</h2>
            <ul className="m-0 flex list-disc flex-col gap-2 pl-5">
              {items.map((t) => <li key={t} className="text-[16px] font-light leading-snug text-ink">{t}</li>)}
            </ul>
          </section>
        ))}
        <p className="m-0 text-[14px] text-mist"><a href="/privacy" className="underline underline-offset-4">Privacy</a> · <a href="/" className="underline underline-offset-4">Back</a></p>
      </div>
    </main>
  );
}
