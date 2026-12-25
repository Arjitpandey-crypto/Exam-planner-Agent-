import { useState } from "react";
import type { FormEvent } from "react";
import type { SetupDraft } from "../types";
import { addLocalDays, getLocalTodayISO } from "../lib/date";
import { SAMPLE_SUBJECT, SAMPLE_SYLLABUS } from "../lib/planner";

interface SetupScreenProps {
  draft: SetupDraft;
  onChangeDraft: (next: SetupDraft) => void;
  onSubmit: (draft: SetupDraft) => Promise<void>;
  isLoading: boolean;
  errorMessage: string | null;
  onDismissError: () => void;
}

export function SetupScreen({
  draft,
  onChangeDraft,
  onSubmit,
  isLoading,
  errorMessage,
  onDismissError,
}: SetupScreenProps) {
  const [validationError, setValidationError] = useState<string | null>(null);

  const todayISO = getLocalTodayISO();
  const minDate = addLocalDays(todayISO, 1);
  const maxDate = addLocalDays(todayISO, 90);

  const handleTrySample = () => {
    setValidationError(null);
    onDismissError();
    onChangeDraft({
      subject: SAMPLE_SUBJECT,
      syllabus: SAMPLE_SYLLABUS,
      examDate: addLocalDays(getLocalTodayISO(), 10),
      hoursPerDay: 2,
    });
  };

  const validateAndSubmit = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (isLoading) return;

    const cleanSubject = draft.subject.trim();
    const cleanSyllabus = draft.syllabus.trim();

    if (!cleanSubject) {
      setValidationError("Please enter the subject name.");
      return;
    }
    if (cleanSyllabus.length < 40) {
      setValidationError("Please paste at least 40 characters of your syllabus.");
      return;
    }
    if (cleanSyllabus.length > 8000) {
      setValidationError("Your syllabus is too long. Please keep it within 8,000 characters.");
      return;
    }
    if (!draft.examDate) {
      setValidationError("Please choose your exam date.");
      return;
    }
    if (draft.examDate < minDate || draft.examDate > maxDate) {
      setValidationError("Please pick an exam date from tomorrow up to 90 days from today.");
      return;
    }
    if (
      !Number.isFinite(draft.hoursPerDay) ||
      draft.hoursPerDay < 1 ||
      draft.hoursPerDay > 8
    ) {
      setValidationError("Study hours per day must be between 1 and 8.");
      return;
    }

    setValidationError(null);
    await onSubmit({
      subject: cleanSubject,
      syllabus: cleanSyllabus,
      examDate: draft.examDate,
      hoursPerDay: draft.hoursPerDay,
    });
  };

  const activeError = validationError ?? errorMessage;
  const charCount = draft.syllabus.length;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-12">
        <div className="min-w-0 lg:col-span-5">
          <p className="text-sm font-medium text-[#1E3BD8]">Exam Planner Agent</p>
          <h1
            className="mt-2 text-3xl font-bold leading-tight tracking-tight text-[#131313] sm:text-4xl"
            style={{ textWrap: "balance" }}
          >
            Turn one syllabus into a calm study plan.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#45433E]">
            Paste the units of one subject and choose your exam date. You get a day-by-day
            schedule, short exam-ready notes, and a 5-question quiz for each topic.
          </p>

          <dl className="mt-8 space-y-5 border-t border-[#DCD5C9] pt-6 text-sm">
            <div>
              <dt className="font-semibold text-[#131313]">Clear daily schedule</dt>
              <dd className="mt-1 text-[#4A4843]">
                Topics are placed in syllabus order with revision days reserved right before
                your exam. Nothing is scheduled on exam day.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-[#131313]">Short notes and practice quiz</dt>
              <dd className="mt-1 text-[#4A4843]">
                Every topic includes a 2-sentence summary, 5 key points, key terms, an exam
                tip, and 5 multiple-choice questions.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-[#131313]">You stay in charge</dt>
              <dd className="mt-1 text-[#4A4843]">
                If you score 2 out of 5 or lower, the agent suggests a 30-minute revision day
                and updates your plan only after you say yes.
              </dd>
            </div>
          </dl>
        </div>

        <div className="min-w-0 lg:col-span-7">
          <form
            onSubmit={validateAndSubmit}
            noValidate
            className="rounded-xl border border-[#DCD5C9] bg-[#FFFFFF] p-5 sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAE5DC] pb-4">
              <h2 className="text-xl font-bold text-[#131313]">Plan setup</h2>
              <button
                type="button"
                onClick={handleTrySample}
                disabled={isLoading}
                className="min-h-[44px] rounded-lg border border-[#C9C2B6] bg-[#FFFFFF] px-4 py-2 text-sm font-semibold text-[#131313] whitespace-nowrap transition-colors hover:bg-[#F7F4EE] disabled:cursor-not-allowed disabled:opacity-60"
              >
                Try a sample
              </button>
            </div>

            <div className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="subject-input"
                  className="block text-sm font-semibold text-[#131313]"
                >
                  Subject name
                </label>
                <input
                  id="subject-input"
                  type="text"
                  required
                  maxLength={200}
                  value={draft.subject}
                  onChange={(e) => {
                    setValidationError(null);
                    onChangeDraft({ ...draft, subject: e.target.value });
                  }}
                  placeholder="For example, Operating Systems"
                  disabled={isLoading}
                  className="mt-1.5 min-h-[46px] w-full rounded-lg border border-[#C9C2B6] bg-[#FFFFFF] px-3.5 py-2.5 text-base text-[#131313] placeholder:text-[#78746C] disabled:bg-[#F7F4EE]"
                />
              </div>

              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="syllabus-input"
                    className="block text-sm font-semibold text-[#131313]"
                  >
                    Syllabus
                  </label>
                  <span className="text-xs text-[#5A5750] tabular-nums whitespace-nowrap">
                    {charCount} / 8000
                  </span>
                </div>
                <p id="syllabus-help" className="mt-1 text-xs text-[#57544D]">
                  Paste only the syllabus. No marks, phone numbers or personal details.
                </p>
                <textarea
                  id="syllabus-input"
                  aria-describedby="syllabus-help"
                  required
                  rows={8}
                  maxLength={8000}
                  value={draft.syllabus}
                  onChange={(e) => {
                    setValidationError(null);
                    onChangeDraft({ ...draft, syllabus: e.target.value });
                  }}
                  placeholder="Paste units and topics of one subject here..."
                  disabled={isLoading}
                  className="mt-2 w-full rounded-lg border border-[#C9C2B6] bg-[#FFFFFF] px-3.5 py-3 text-base leading-relaxed text-[#131313] placeholder:text-[#78746C] disabled:bg-[#F7F4EE]"
                />
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="exam-date-input"
                    className="block text-sm font-semibold text-[#131313]"
                  >
                    Exam date
                  </label>
                  <input
                    id="exam-date-input"
                    type="date"
                    required
                    min={minDate}
                    max={maxDate}
                    value={draft.examDate}
                    onChange={(e) => {
                      setValidationError(null);
                      onChangeDraft({ ...draft, examDate: e.target.value });
                    }}
                    disabled={isLoading}
                    className="mt-1.5 min-h-[46px] w-full rounded-lg border border-[#C9C2B6] bg-[#FFFFFF] px-3.5 py-2.5 text-base text-[#131313] tabular-nums disabled:bg-[#F7F4EE]"
                  />
                  <p className="mt-1 text-xs text-[#57544D]">
                    Tomorrow up to 90 days from today
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="hours-input"
                    className="block text-sm font-semibold text-[#131313]"
                  >
                    Study hours per day
                  </label>
                  <select
                    id="hours-input"
                    value={draft.hoursPerDay}
                    onChange={(e) => {
                      setValidationError(null);
                      onChangeDraft({
                        ...draft,
                        hoursPerDay: Number(e.target.value),
                      });
                    }}
                    disabled={isLoading}
                    className="mt-1.5 min-h-[46px] w-full rounded-lg border border-[#C9C2B6] bg-[#FFFFFF] px-3.5 py-2.5 text-base text-[#131313] tabular-nums disabled:bg-[#F7F4EE]"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((h) => (
                      <option key={h} value={h}>
                        {h} {h === 1 ? "hour" : "hours"} per day
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {activeError && (
              <div
                role="alert"
                className="mt-5 rounded-lg border border-[#E5B8B8] bg-[#FDF2F2] p-4 text-sm text-[#991B1B]"
              >
                <p className="font-medium">{activeError}</p>
                {!validationError && errorMessage && !isLoading && (
                  <button
                    type="button"
                    onClick={() => validateAndSubmit()}
                    className="mt-3 min-h-[40px] rounded-md border border-[#991B1B] bg-[#FFFFFF] px-4 py-1.5 text-sm font-semibold text-[#991B1B] transition-colors hover:bg-[#FCE8E8]"
                  >
                    Try again
                  </button>
                )}
              </div>
            )}

            <div className="mt-6">
              <button
                type="submit"
                disabled={isLoading}
                className="min-h-[48px] w-full rounded-lg bg-[#1E3BD8] px-5 py-3 text-base font-semibold text-[#FFFFFF] transition-colors hover:bg-[#1730B0] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isLoading ? "Reading your syllabus..." : "Make my plan"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
