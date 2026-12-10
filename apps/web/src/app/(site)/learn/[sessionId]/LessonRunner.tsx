"use client";

import {
  Button,
  buttonClassName,
  Card,
  ConfidencePicker,
  Feedback,
  englishAnswerToMathJson,
  LatexError,
  linkClassName,
  LiveRegion,
  type Confidence,
} from "@eddy/ui";
import NextLink from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";

import { AnswerBox, type AnswerSubmission } from "@/components/AnswerBox";
import { Stem } from "@/components/Stem";
import type { Preferences } from "@/lib/session";

import { sendInput, type LessonInput, type LessonOut } from "../actions";
import { LessonScene } from "./LessonScene";
import { LessonSolution } from "./LessonSolution";

type Entry = Record<string, unknown> & { type: string; turn?: number };

function text(entry: Entry, key: string): string {
  const value = entry[key];
  return typeof value === "string" ? value : "";
}

/** One thing the lesson showed: a tutor message, a question, a mark, a scene, the script. */
function OutboxEntry({
  entry,
  preferences,
  fresh,
}: {
  entry: Entry;
  preferences: Preferences;
  fresh: boolean;
}) {
  switch (entry.type) {
    case "tutor":
      return (
        <div className="rounded-card border border-rule bg-paper-raised p-4">
          <p className="m-0 mb-1 text-caption font-semibold text-ink-muted">Eddy</p>
          <p className="m-0 whitespace-pre-line">{text(entry, "text")}</p>
        </div>
      );
    case "student":
      return (
        <div className="ml-auto max-w-[85%] rounded-card border border-rule p-4">
          <p className="m-0 mb-1 text-caption font-semibold text-ink-muted">You</p>
          <p className="m-0 whitespace-pre-line text-student">{text(entry, "text")}</p>
        </div>
      );
    case "item":
      return (
        <Card as="section" aria-label="Question" className="flex flex-col gap-2">
          {entry.faded ? (
            <p className="m-0 text-caption text-ink-muted">Finish this one off</p>
          ) : null}
          <Stem markdown={text(entry, "stem")} />
        </Card>
      );
    case "marked":
      return entry.correct ? (
        <Feedback kind="correct" title="That is right">
          <p className="m-0">Well worked.</p>
        </Feedback>
      ) : (
        <Feedback kind="info" title="Not quite">
          <p className="m-0">Let&apos;s look at it together.</p>
        </Feedback>
      );
    case "solution":
      return (
        <LessonSolution
          stem={text(entry, "stem")}
          latex={text(entry, "latex")}
          method={text(entry, "method")}
          blank={entry.blank === true}
          negatives={entry.negatives as { a: number; b: number } | null}
          reduce={preferences.motion === "reduce"}
          autoPlay={fresh && entry.blank === true}
        />
      );
    case "scene":
      return (
        <LessonScene
          spec={entry.spec}
          reduceMotion={preferences.motion === "reduce"}
          captionsOnly={preferences.captions_only}
        />
      );
    case "unreadable":
      return (
        <Feedback kind="info" title="Eddy could not read that">
          <p className="m-0">{text(entry, "text")}</p>
        </Feedback>
      );
    case "script":
      return (
        <section
          aria-labelledby="support"
          className="rounded-card border border-l-4 border-rule border-l-focus bg-paper-raised p-6"
        >
          <h2 id="support" className="m-0 mb-3 text-h3">
            Help is here
          </h2>
          <p className="m-0 whitespace-pre-line">{text(entry, "text")}</p>
        </section>
      );
    case "end":
      return (
        <Feedback kind="info" title={entry.reason === "PAUSED" ? "Paused" : "Lesson finished"}>
          <p className="m-0">
            {entry.reason === "PAUSED"
              ? "Your place is saved. Carry on whenever you like."
              : "Good place to stop. Eddy has updated your plan."}
          </p>
        </Feedback>
      );
    default:
      return null;
  }
}

export function LessonRunner({
  initial,
  preferences,
}: {
  initial: LessonOut;
  preferences: Preferences;
}) {
  // Eddy cannot send a report to anyone, so the link is named for what the page is (ADR-0036).
  const helpLabel = "Worried about something?";
  const [lesson, setLesson] = useState(initial);
  const [entries, setEntries] = useState<Entry[]>(initial.outbox as Entry[]);
  const [error, setError] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();
  const [confidence, setConfidence] = useState<Confidence | null>(null);
  const [message, setMessage] = useState("");
  const [reply, setReply] = useState("");
  const [timeUp, setTimeUp] = useState(false);
  const history = useRef<HTMLOListElement>(null);
  const [firstNewEntry, setFirstNewEntry] = useState<number | null>(null);
  const waiting = new Set(lesson.waiting_for);

  useEffect(() => {
    const minutes = preferences.session_minutes;
    const timer = window.setTimeout(() => setTimeUp(true), minutes * 60 * 1000);
    return () => window.clearTimeout(timer);
  }, [preferences.session_minutes]);

  useEffect(() => {
    if (firstNewEntry === null) return;
    history.current?.children[firstNewEntry]?.scrollIntoView({ block: "start" });
  }, [firstNewEntry]);

  function send(input: LessonInput, echo?: string) {
    if (pending) return;
    startTransition(async () => {
      const question = entries.findLast((entry) => entry.type === "item");
      const result = await sendInput(
        lesson.session_id,
        input.kind === "answer" && typeof question?.item_id === "string"
          ? { ...input, item_id: question.item_id }
          : input,
      );
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setError(undefined);
      setConfidence(null);
      setMessage("");
      setReply("");
      setLesson(result.lesson);
      const student = echo ? [{ type: "student", text: echo }] : [];
      setFirstNewEntry(entries.length + student.length);
      setEntries((old) => [...old, ...student, ...(result.lesson.outbox as Entry[])]);
    });
  }

  function answer(submission: AnswerSubmission) {
    send({ kind: "answer", mathjson: submission.mathjson ?? "" });
  }

  function replyToHint() {
    const words = reply.trim();
    if (!words) return;
    if (waiting.has("answer")) {
      try {
        const mathjson = englishAnswerToMathJson(words);
        send({ kind: "answer", mathjson }, words);
        return;
      } catch (caught) {
        if (!(caught instanceof LatexError)) throw caught;
        if (
          !/\b(?:help|hint|stuck|confused|understand|unsure)\b|(?:do not|don't|don’t) know|^(?:how|what|why|where)\b/i.test(
            words,
          )
        ) {
          setError(
            "Eddy could not read your answer. Try writing the final value, for example 1/2, or choose Give me a hint.",
          );
          return;
        }
      }
    }
    // Working, questions and requests for help continue the hint without recording a guess.
    send({ kind: "help" }, words);
  }

  const ended = lesson.ended !== null && lesson.ended !== undefined;

  return (
    <div className="flex flex-col gap-6">
      <ol
        ref={history}
        className="m-0 flex list-none flex-col gap-4 p-0"
        aria-label="This lesson so far"
      >
        {entries.map((entry, index) => (
          <li key={index}>
            <OutboxEntry
              entry={entry}
              preferences={preferences}
              fresh={index >= initial.outbox.length}
            />
          </li>
        ))}
      </ol>
      <LiveRegion>
        {pending ? <p className="m-0 text-ink-muted">Eddy is writing</p> : null}
        {error ? (
          <Feedback kind="info" title="That did not work">
            <p className="m-0">{error}</p>
          </Feedback>
        ) : null}
        {timeUp && !ended ? (
          <Feedback kind="info" title="Good place to stop">
            <p className="m-0">
              You have been working for a while. Your place is saved if you want a break.
            </p>
          </Feedback>
        ) : null}
      </LiveRegion>

      {ended ? (
        <div className="flex flex-wrap gap-4">
          <NextLink href="/home" className={buttonClassName("accent")}>
            Back to today
          </NextLink>
          <NextLink href="/progress" className={buttonClassName("secondary")}>
            See my progress
          </NextLink>
        </div>
      ) : (
        <section aria-label="Your turn" className="flex flex-col gap-6 border-t border-rule pt-6">
          {waiting.has("answer") ? (
            <AnswerBox onSubmit={answer} busy={pending} askConfidence={false} />
          ) : null}
          {waiting.has("confidence") ? (
            <div className="flex flex-col gap-4">
              <ConfidencePicker
                legend="How sure are you?"
                value={confidence}
                onChange={setConfidence}
              />
              <div>
                <Button
                  variant="accent"
                  busy={pending}
                  onClick={() =>
                    confidence
                      ? send({ kind: "confidence", value: confidence })
                      : setError("Say how sure you are first.")
                  }
                >
                  Mark it
                </Button>
              </div>
            </div>
          ) : null}
          {waiting.has("watched") ? (
            <div>
              <Button variant="accent" busy={pending} onClick={() => send({ kind: "watched" })}>
                I have watched it
              </Button>
            </div>
          ) : null}
          {waiting.has("continue") ? (
            <div>
              <Button variant="accent" busy={pending} onClick={() => send({ kind: "continue" })}>
                Continue
              </Button>
            </div>
          ) : null}
          <div className="flex flex-col gap-3 rounded-card border border-rule p-4">
            {waiting.has("message") ? (
              <h2 className="m-0 text-h4">Ask Eddy</h2>
            ) : waiting.has("help") ? (
              <h2 className="m-0 text-h4">Stuck?</h2>
            ) : null}
            {!waiting.has("message") && waiting.has("help") ? (
              <form
                className="flex flex-col items-start gap-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  replyToHint();
                }}
              >
                <label htmlFor="hint-reply" className="font-semibold">
                  Reply in your own words
                </label>
                <p id="hint-reply-help" className="m-0 text-caption text-ink-muted">
                  {waiting.has("answer")
                    ? "Give your answer in a sentence, or describe where you got stuck for another hint."
                    : "Tell Eddy where you got stuck for another hint."}
                </p>
                <textarea
                  id="hint-reply"
                  disabled={pending}
                  aria-describedby="hint-reply-help"
                  value={reply}
                  onChange={(event) => setReply(event.target.value)}
                  maxLength={1000}
                  rows={2}
                  className="min-h-11 w-full rounded-control border border-field-border bg-paper-raised p-3 text-ink"
                />
                <div className="flex flex-wrap gap-3">
                  <Button type="submit" variant="secondary" disabled={!reply.trim()} busy={pending}>
                    Send reply
                  </Button>
                  <Button variant="secondary" busy={pending} onClick={() => send({ kind: "help" })}>
                    Give me a hint
                  </Button>
                </div>
              </form>
            ) : null}
            {waiting.has("message") ? (
              <form
                className="flex flex-col gap-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  const value = message.trim();
                  if (!value) return;
                  send({ kind: "message", text: value }, value);
                }}
              >
                <label htmlFor="tutor-message" className="font-semibold">
                  Your message
                </label>
                <textarea
                  id="tutor-message"
                  disabled={pending}
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  maxLength={1000}
                  rows={2}
                  className="min-h-11 w-full rounded-control border border-field-border bg-paper-raised p-3 text-ink"
                />
                <div className="flex flex-wrap items-center gap-4">
                  <Button type="submit" variant="secondary" busy={pending}>
                    Send
                  </Button>
                  {waiting.has("help") ? (
                    <Button variant="quiet" busy={pending} onClick={() => send({ kind: "help" })}>
                      I am stuck: give me a hint
                    </Button>
                  ) : null}
                </div>
              </form>
            ) : null}
            <p className="m-0 text-caption text-ink-muted">
              Eddy gives hints, never just the answer.{" "}
              <NextLink href="/concern" className={linkClassName}>
                {helpLabel}
              </NextLink>
            </p>
          </div>
          {waiting.has("pause") ? (
            <div>
              <Button variant="quiet" busy={pending} onClick={() => send({ kind: "pause" })}>
                Stop for now
              </Button>
            </div>
          ) : null}
        </section>
      )}
    </div>
  );
}
