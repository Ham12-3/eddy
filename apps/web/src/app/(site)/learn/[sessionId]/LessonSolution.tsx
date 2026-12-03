"use client";

import { Button, Card, Maths } from "@eddy/ui";
import { useEffect, useRef, useState } from "react";
import { Stem } from "@/components/Stem";

/** A neutral walkthrough when Eddy has no evidence for a particular mistake. */
export function LessonSolution({
  stem,
  latex,
  method,
  blank,
  negatives,
  reduce,
  autoPlay = false,
}: {
  stem: string;
  latex: string;
  method: string;
  blank: boolean;
  negatives: { a: number; b: number } | null;
  reduce: boolean;
  autoPlay?: boolean;
}) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(
    () =>
      autoPlay &&
      !reduce &&
      typeof window !== "undefined" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const panel = useRef<HTMLDivElement>(null);
  const far = negatives ? Math.max(negatives.a, negatives.b) : 0;
  const near = negatives ? Math.min(negatives.a, negatives.b) : 0;
  const x = (distance: number) => 92 - (84 * distance) / far;

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(
      () => {
        setStep(step + 1);
        if (step === 1) setPlaying(false);
      },
      step === 0 ? 2000 : 5500,
    );
    return () => clearTimeout(timer);
  }, [playing, step]);

  useEffect(() => {
    if (reduce || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const frames = [{ transform: "translateY(6px)" }, { transform: "translateY(0)" }];
    const animation = panel.current?.animate(frames, { duration: 300, easing: "ease-out" });
    return () => animation?.cancel();
  }, [step, reduce]);

  function move(to: number) {
    setPlaying(false);
    setStep(to);
  }

  return (
    <Card as="section" aria-label="Solution" className="flex flex-col gap-4">
      <h3 className="m-0 text-h4">
        {blank ? "Blank answer counted as incorrect" : "See how to solve it"}
      </h3>
      <Stem markdown={stem} />
      {negatives && (
        <div aria-hidden="true" className="relative mx-2 h-24">
          <div className="absolute inset-x-0 top-1/2 border-t-2 border-current" />
          {[0, near, far].map((distance, i) => (
            <span
              key={distance}
              className="absolute -translate-x-1/2 font-semibold"
              style={{ left: x(distance) + "%", top: i === 1 ? "60%" : "5%" }}
            >
              {-distance}
            </span>
          ))}
          <span
            className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-ink motion-safe:transition-[left] motion-safe:duration-700"
            style={{
              left: x([0, near, far][step] ?? 0) + "%",
              transitionDuration: reduce ? "0s" : undefined,
            }}
          />
        </div>
      )}
      <div ref={panel} aria-live="polite">
        <p className="font-semibold">Step {step + 1} of 3</p>
        {step === 0 && (
          <p>
            {negatives
              ? "Start at zero. Smaller numbers lie further left."
              : "Read the question. Which quantity do you need to find?"}
          </p>
        )}
        {step === 1 && <p>{negatives ? `Move ${near} places left to reach −${near}.` : method}</p>}
        {step === 2 && (
          <>
            <p>
              {negatives
                ? `Move another ${far - near} places left to reach −${far}. It is further left, so it is smaller.`
                : "Check your result against the question."}
            </p>
            <p className="font-semibold">
              Correct answer <Maths latex={latex} />
            </p>
          </>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          disabled={step === 0}
          onClick={() => move(step - 1)}
        >
          Previous step
        </Button>
        <Button
          type="button"
          variant="accent"
          onClick={() => {
            if (step === 2) setStep(0);
            setPlaying(!playing);
          }}
        >
          {playing ? "Pause" : step === 2 ? "Replay" : "Play"}
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={step === 2}
          onClick={() => move(step + 1)}
        >
          Next step
        </Button>
      </div>
    </Card>
  );
}
