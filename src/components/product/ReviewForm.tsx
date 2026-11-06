"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { TextField, TextareaField } from "./fields";

const textarea = { id: "reviewBody", type: "textarea", label: "Your review", placeholder: "What did you think of it?" } as const;

export function ReviewForm({ productSlug }: { productSlug: string }) {
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [problem, setProblem] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!rating) return setProblem("Please choose a star rating.");
    setState("sending");
    setProblem(null);
    try {
      const response = await fetch("/api/reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productSlug, rating, title, body, authorName, email, website }) });
      if (response.ok) return setState("done");
      const data = (await response.json().catch(() => ({}))) as { error?: string; issues?: Record<string, string[]> };
      setProblem(data.issues ? "Please check your name, email and review. Reviews need at least 10 characters." : data.error ?? "Your review could not be sent. Please try again.");
    } catch {
      setProblem("Your review could not be sent. Please try again.");
    }
    setState("idle");
  }

  if (state === "done") return <p role="status" className="bg-canvas-soft px-4 py-3 text-sm">Thank you! Your review will appear once our team has checked it.</p>;

  return (
    <form onSubmit={submit} className="max-w-xl space-y-4">
      <h3 className="font-display text-lg font-medium">Write a review</h3>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Your rating</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((stars) => (
            <label key={stars} className="cursor-pointer rounded has-focus-visible:outline-2 has-focus-visible:outline-mauve">
              <input type="radio" name="rating" value={stars} checked={rating === stars} onChange={() => setRating(stars)} className="sr-only" aria-label={`${stars} ${stars === 1 ? "star" : "stars"}`} />
              <Star className={`h-6 w-6 ${stars <= rating ? "fill-star text-star" : "text-line-strong"}`} strokeWidth={1.5} aria-hidden="true" />
            </label>
          ))}
        </div>
      </fieldset>
      <TextField field={{ id: "reviewTitle", type: "text", label: "Title (optional)" }} value={title} onChange={(value) => setTitle(value as string)} />
      <TextareaField field={textarea} value={body} onChange={(value) => setBody(value as string)} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField field={{ id: "reviewName", type: "text", label: "Name" }} value={authorName} onChange={(value) => setAuthorName(value as string)} autoComplete="name" />
        <TextField field={{ id: "reviewEmail", type: "text", label: "Email" }} value={email} onChange={(value) => setEmail(value as string)} inputType="email" autoComplete="email" />
      </div>
      <p className="text-xs text-ink-muted">Your email is never shown. We use it to confirm purchases.</p>
      {/* Hidden from people, so only bots fill it in. */}
      <input type="text" name="website" value={website} onChange={(event) => setWebsite(event.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-px w-px opacity-0" />
      {problem && <p role="alert" className="text-sm text-red-600">{problem}</p>}
      <button disabled={state === "sending"} className="bg-mauve px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-mauve-hover disabled:opacity-60">
        {state === "sending" ? "Sending…" : "Submit review"}
      </button>
    </form>
  );
}
