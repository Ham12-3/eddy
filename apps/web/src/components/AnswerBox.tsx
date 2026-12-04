"use client";

import {
  Button,
  ConfidencePicker,
  LatexError,
  latexToMathJson,
  MathField,
  type Confidence,
  type MathJson,
} from "@eddy/ui";
import { useState, useSyncExternalStore } from "react";

// A form rendered on the server can submit a GET before React attaches its handler.
const subscribe = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

export interface AnswerSubmission {
  mathjson: MathJson | null;
  confidence: Confidence;
  dontKnow: boolean;
}

/**
 * The maths field, then how sure the student is, then Check (SPEC.md section 4.2: confidence is
 * asked before marking). What they typed becomes MathJSON here; maths-core does the checking.
 */
export function AnswerBox({
  onSubmit,
  busy,
  error,
  allowDontKnow = false,
  askConfidence = true,
}: {
  onSubmit: (answer: AnswerSubmission) => void;
  busy: boolean;
  error?: string;
  allowDontKnow?: boolean;
  askConfidence?: boolean;
}) {
  const [latex, setLatex] = useState("");
  const [selection, setSelection] = useState("");
  const [confidence, setConfidence] = useState<Confidence | null>(null);
  const [problem, setProblem] = useState<string | undefined>();
  const interactive = useSyncExternalStore(subscribe, clientReady, serverReady);

  function submit(dontKnow: boolean, answer = latex) {
    if (dontKnow || !answer.replace(/\\text\{[\s~]*\}/g, "").trim()) {
      onSubmit({ mathjson: null, confidence: 1, dontKnow: true });
      return;
    }
    let mathjson: MathJson;
    try {
      mathjson = latexToMathJson(answer);
    } catch (caught) {
      setProblem(caught instanceof LatexError ? caught.message : "That answer could not be read.");
      return;
    }
    if (askConfidence && confidence === null) {
      setProblem("Say how sure you are first.");
      return;
    }
    setProblem(undefined);
    onSubmit({ mathjson, confidence: confidence ?? 3, dontKnow: false });
  }

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        submit(false);
      }}
    >
      <MathField
        label="Your answer"
        hint="Choose Text to write ‘My answer is seven because …’ or Maths for fractions. Eddy checks your answer only. You can also highlight your final answer. Leave the box empty to see the answer and count it as incorrect."
        value={latex}
        onChange={(value) => {
          setLatex(value);
          setProblem(undefined);
        }}
        onSelectAnswer={setSelection}
        error={problem ?? error}
      />
      {askConfidence ? (
        <ConfidencePicker legend="How sure are you?" value={confidence} onChange={setConfidence} />
      ) : null}
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" variant="accent" busy={busy} disabled={!interactive}>
          Check my answer
        </Button>
        {selection && (
          <Button
            variant="secondary"
            busy={busy}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => submit(false, selection)}
          >
            Check selected answer
          </Button>
        )}
        {allowDontKnow ? (
          <Button
            type="button"
            variant="quiet"
            busy={busy}
            disabled={!interactive}
            onClick={() => submit(true)}
          >
            I do not know this yet
          </Button>
        ) : null}
      </div>
    </form>
  );
}
