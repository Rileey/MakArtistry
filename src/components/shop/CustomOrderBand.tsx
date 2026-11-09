import Link from "next/link";
import { Crown } from "lucide-react";

const TONES = {
  dark: { band: "bg-charcoal text-white", text: "text-white/70", button: "bg-mauve hover:bg-mauve-hover" },
  light: { band: "bg-surface-muted text-ink", text: "text-ink-soft", button: "bg-charcoal text-white hover:bg-ink" },
};

type BandText = { customTitle: string; customLineOne: string; customLineTwo: string; customButton: string };

export function CustomOrderBand({ text, tone }: { text: BandText; tone: keyof typeof TONES }) {
  const style = TONES[tone];
  return (
    <section className={`${style.band} py-20 text-center`}>
      <div className="mx-auto max-w-xl px-5">
        <Crown className="mx-auto h-8 w-8" strokeWidth={1} />
        <h2 className="mt-4 font-display text-2xl font-medium">{text.customTitle}</h2>
        <p className={`mt-3 text-sm leading-relaxed ${style.text}`}>
          {text.customLineOne}
          <br />
          {text.customLineTwo}
        </p>
        <Link href="/custom-order" className={`mt-6 inline-block px-6 py-2.5 text-sm font-medium transition-colors ${style.button}`}>
          {text.customButton}
        </Link>
      </div>
    </section>
  );
}
