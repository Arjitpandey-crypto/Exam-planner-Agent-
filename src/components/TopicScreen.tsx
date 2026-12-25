import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import type {
  PendingSuggestion,
  QuizQuestion,
  StudyTopic,
} from "../types";
import { formatShortDate } from "../lib/date";
import { StatusLabel } from "./StatusLabel";

export type TopicViewMode = "notes" | "quiz" | "results";

interface TopicScreenProps {
  subject: string;
  topic: StudyTopic;
  mode: TopicViewMode;
  onChangeMode: (mode: TopicViewMode) => void;
  onBackToPlan: () => void;
  isLoadingContent: boolean;
  isLoadingRetake: boolean;
  loadingText: string;
  errorMessage: string | null;
  onRetryLoadContent: () => void;
  onRetryRetake: () => void;
  onStartQuiz: () => void;
  onStartRetake: () => void;
  onSubmitQuiz: (questions: QuizQuestion[], answers: number[]) => void;
  pendingSuggestion: PendingSuggestion | null;
  decisionFeedback: string | null;
  existingRevisionDate: string | null;
  onAcceptSuggestion: () => void;
  onDeclineSuggestion: () => void;
  clearedRevisionNotice: boolean;
}

export function TopicScreen({
  subject,
  topic,
  mode,
  onChangeMode,
  onBackToPlan,
  isLoadingContent,
  isLoadingRetake,
  loadingText,
  errorMessage,
  onRetryLoadContent,
  onRetryRetake,
  onStartQuiz,
  onStartRetake,
  onSubmitQuiz,
  pendingSuggestion,
  decisionFeedback,
  existingRevisionDate,
  onAcceptSuggestion,
  onDeclineSuggestion,
  clearedRevisionNotice,
}: TopicScreenProps) {
  const activeQuiz = topic.activeQuiz ?? topic.content?.initialQuiz ?? [];
  const [selectedAnswers, setSelectedAnswers] = useState<Array<number | null>>([
    null,
    null,
    null,
    null,
    null,
  ]);

  // Reset radio selections whenever a fresh quiz starts or the topic/mode switches to quiz.
  useEffect(() => {
    if (mode === "quiz") {
      setSelectedAnswers(activeQuiz.map(() => null));
    }
  }, [mode, topic.id, topic.activeQuiz]);

  const answeredCount = selectedAnswers.filter((a) => a !== null).length;
  const allAnswered = activeQuiz.length === 5 && answeredCount === 5;
  const isBusy = isLoadingContent || isLoadingRetake;
  const canRetake = topic.status === "Weak" || topic.status === "Okay";

  const handleSelectOption = (questionIndex: number, optionIndex: number) => {
    setSelectedAnswers((prev) => {
      const next = [...prev];
      next[questionIndex] = optionIndex;
      return next;
    });
  };

  const handleQuizSubmit = () => {
    if (!allAnswered) return;
    onSubmitQuiz(
      activeQuiz,
      selectedAnswers.map((a) => a as number)
    );
  };

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      <div className="mb-6">
        <button
          type="button"
          onClick={onBackToPlan}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#C9C2B6] bg-[#FFFFFF] px-4 py-2 text-sm font-semibold text-[#131313] whitespace-nowrap transition-colors hover:bg-[#F7F4EE]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to plan
        </button>
      </div>

      {/* Topic Header */}
      <header className="rounded-xl border border-[#DCD5C9] bg-[#FFFFFF] p-5 sm:p-7">
        <p className="text-sm font-medium text-[#1E3BD8]">{subject}</p>
        <h1 className="mt-1 break-words text-2xl font-bold leading-tight text-[#131313] sm:text-3xl">
          {topic.title}
        </h1>
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#57544D]">
          {topic.unit && (
            <>
              <span>{topic.unit}</span>
              <span aria-hidden="true" className="text-[#B8B1A5]">
                ·
              </span>
            </>
          )}
          <span>{topic.difficulty}</span>
          <span aria-hidden="true" className="text-[#B8B1A5]">
            ·
          </span>
          <span className="tabular-nums">{topic.minutes} min</span>
          <span aria-hidden="true" className="text-[#B8B1A5]">
            ·
          </span>
          <span className="tabular-nums">{formatShortDate(topic.scheduledDate)}</span>
          <span aria-hidden="true" className="text-[#B8B1A5]">
            ·
          </span>
          <StatusLabel status={topic.status} />
        </div>
      </header>

      {/* Loading State */}
      {isBusy && (
        <section
          role="status"
          aria-live="polite"
          className="mt-6 rounded-xl border border-[#DCD5C9] bg-[#FFFFFF] p-8 text-center"
        >
          <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-[#DCD5C9] border-t-[#1E3BD8]" />
          <p className="mt-4 text-base font-semibold text-[#131313]">{loadingText}</p>
          <p className="mt-1 text-sm text-[#57544D]">
            This usually takes a few seconds. Please keep this page open.
          </p>
        </section>
      )}

      {/* Error State */}
      {!isBusy && errorMessage && (
        <section
          role="alert"
          className="mt-6 rounded-xl border border-[#E5B8B8] bg-[#FDF2F2] p-6 text-[#991B1B]"
        >
          <p className="text-base font-semibold">{errorMessage}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={topic.content ? onRetryRetake : onRetryLoadContent}
              className="min-h-[44px] rounded-lg bg-[#1E3BD8] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#1730B0]"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={onBackToPlan}
              className="min-h-[44px] rounded-lg border border-[#C9C2B6] bg-[#FFFFFF] px-5 py-2.5 text-sm font-semibold text-[#131313] transition-colors hover:bg-[#F7F4EE]"
            >
              Back to plan
            </button>
          </div>
        </section>
      )}

      {/* NOTES VIEW */}
      {!isBusy && !errorMessage && mode === "notes" && topic.content && (
        <section className="mt-6 space-y-6 rounded-xl border border-[#DCD5C9] bg-[#FFFFFF] p-5 sm:p-8">
          <div>
            <h2 className="text-lg font-bold text-[#131313]">Summary</h2>
            <p className="mt-2 text-base leading-relaxed text-[#2C2B28]">
              {topic.content.notes.summary}
            </p>
          </div>

          <div className="border-t border-[#EAE5DC] pt-6">
            <h2 className="text-lg font-bold text-[#131313]">Key points</h2>
            <ul className="mt-3 list-disc space-y-2.5 pl-5 text-base leading-relaxed text-[#2C2B28]">
              {topic.content.notes.keyPoints.map((point, idx) => (
                <li key={idx}>{point}</li>
              ))}
            </ul>
          </div>

          <div className="border-t border-[#EAE5DC] pt-6">
            <h2 className="text-lg font-bold text-[#131313]">Key terms</h2>
            <dl className="mt-3 divide-y divide-[#EFECE4] border-y border-[#EFECE4]">
              {topic.content.notes.keyTerms.map((item, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4"
                >
                  <dt className="text-sm font-semibold text-[#131313]">{item.term}</dt>
                  <dd className="text-sm leading-relaxed text-[#3D3B36] sm:col-span-2">
                    {item.meaning}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="rounded-lg border border-[#DCD5C9] bg-[#FAF8F4] p-4 sm:p-5">
            <h2 className="text-sm font-bold text-[#131313]">Exam tip</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#2C2B28]">
              {topic.content.notes.examTip}
            </p>
          </div>

          <div className="flex flex-col gap-3 border-t border-[#EAE5DC] pt-6 sm:flex-row">
            <button
              type="button"
              onClick={onStartQuiz}
              className="min-h-[48px] flex-1 rounded-lg bg-[#1E3BD8] px-6 py-3 text-base font-semibold text-[#FFFFFF] transition-colors hover:bg-[#1730B0] sm:flex-none"
            >
              Start quiz
            </button>
            {canRetake && (
              <button
                type="button"
                onClick={onStartRetake}
                disabled={isBusy}
                className="min-h-[48px] flex-1 rounded-lg border border-[#1E3BD8] bg-[#FFFFFF] px-6 py-3 text-base font-semibold text-[#1E3BD8] transition-colors hover:bg-[#EEF2FF] disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
              >
                Retake quiz
              </button>
            )}
          </div>
        </section>
      )}

      {/* QUIZ VIEW */}
      {!isBusy && !errorMessage && mode === "quiz" && activeQuiz.length === 5 && (
        <section className="mt-6 rounded-xl border border-[#DCD5C9] bg-[#FFFFFF] p-5 sm:p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#EAE5DC] pb-4">
            <div>
              <h2 className="text-xl font-bold text-[#131313]">
                {topic.activeQuizIsRetake ? "Retake quiz" : "Topic quiz"}
              </h2>
              <p className="mt-0.5 text-sm text-[#57544D]">
                Answer all 5 questions and press Submit.
              </p>
            </div>
            <span className="text-sm font-semibold text-[#3D3B36] tabular-nums">
              {answeredCount} of 5 answered
            </span>
          </div>

          <div className="mt-6 space-y-8">
            {activeQuiz.map((q, qIdx) => (
              <fieldset
                key={qIdx}
                className="min-w-0 border-b border-[#EFECE4] pb-6 last:border-b-0 last:pb-0"
              >
                <legend className="text-base font-semibold leading-snug text-[#131313]">
                  <span className="tabular-nums">{qIdx + 1}.</span> {q.question}
                </legend>
                <div className="mt-3 space-y-2.5">
                  {q.options.map((option, optIdx) => {
                    const isSelected = selectedAnswers[qIdx] === optIdx;
                    const inputId = `q-${qIdx}-opt-${optIdx}`;
                    return (
                      <label
                        key={optIdx}
                        htmlFor={inputId}
                        className={`flex min-h-[48px] cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 text-sm leading-snug transition-colors ${
                          isSelected
                            ? "border-[#1E3BD8] bg-[#EEF2FF] font-medium text-[#131313]"
                            : "border-[#DCD5C9] bg-[#FFFFFF] text-[#2C2B28] hover:bg-[#FAF8F4]"
                        }`}
                      >
                        <input
                          id={inputId}
                          type="radio"
                          name={`question-${qIdx}`}
                          checked={isSelected}
                          onChange={() => handleSelectOption(qIdx, optIdx)}
                          className="h-4 w-4 shrink-0 accent-[#1E3BD8]"
                        />
                        <span className="min-w-0 break-words">{option}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </div>

          <div className="mt-8 flex flex-col gap-3 border-t border-[#EAE5DC] pt-6 sm:flex-row">
            <button
              type="button"
              onClick={handleQuizSubmit}
              disabled={!allAnswered}
              className="min-h-[48px] flex-1 rounded-lg bg-[#1E3BD8] px-6 py-3 text-base font-semibold text-[#FFFFFF] transition-colors hover:bg-[#1730B0] disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
            >
              Submit
            </button>
            <button
              type="button"
              onClick={() => onChangeMode("notes")}
              className="min-h-[48px] flex-1 rounded-lg border border-[#C9C2B6] bg-[#FFFFFF] px-6 py-3 text-base font-semibold text-[#131313] transition-colors hover:bg-[#F7F4EE] sm:flex-none"
            >
              Read notes
            </button>
          </div>
        </section>
      )}

      {/* RESULTS VIEW */}
      {!isBusy && !errorMessage && mode === "results" && topic.lastAttempt && (
        <div className="mt-6 space-y-6">
          {/* Score Card */}
          <section className="rounded-xl border border-[#DCD5C9] bg-[#FFFFFF] p-5 sm:p-8">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-[#57544D]">Quiz score</p>
                <p className="mt-1 text-3xl font-bold text-[#131313] tabular-nums">
                  {topic.lastAttempt.score} out of 5
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-[#57544D]">Topic status</p>
                <div className="mt-1">
                  <StatusLabel status={topic.status} />
                </div>
              </div>
            </div>

            {topic.lastAttempt.score >= 3 && (
              <div className="mt-5 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-4 text-sm font-medium text-[#166534]">
                Good. This topic is on track.
                {clearedRevisionNotice
                  ? " Your scheduled revision has been marked as done."
                  : ""}
              </div>
            )}

            {/* Agent Suggestion Box (only when score <= 2 and no duplicate waiting revision) */}
            {topic.lastAttempt.score <= 2 && pendingSuggestion && (
              <div className="mt-6 rounded-xl border-2 border-[#1E3BD8] bg-[#F7F9FF] p-5">
                <h2 className="text-base font-bold text-[#1E3BD8]">Agent suggestion</h2>
                <div className="mt-3 space-y-2 text-sm leading-relaxed text-[#131313]">
                  <p>
                    <strong className="font-semibold">Noticed:</strong>{" "}
                    {pendingSuggestion.noticed}
                  </p>
                  <p>
                    <strong className="font-semibold">Suggestion:</strong>{" "}
                    {pendingSuggestion.suggestion}
                  </p>
                  <p>
                    <strong className="font-semibold">Question:</strong>{" "}
                    {pendingSuggestion.question}
                  </p>
                </div>
                <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={onAcceptSuggestion}
                    className="min-h-[46px] flex-1 rounded-lg bg-[#1E3BD8] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] whitespace-nowrap transition-colors hover:bg-[#1730B0] sm:flex-none"
                  >
                    Yes, update my plan
                  </button>
                  <button
                    type="button"
                    onClick={onDeclineSuggestion}
                    className="min-h-[46px] flex-1 rounded-lg border border-[#C9C2B6] bg-[#FFFFFF] px-5 py-2.5 text-sm font-semibold text-[#131313] whitespace-nowrap transition-colors hover:bg-[#F7F4EE] sm:flex-none"
                  >
                    No, keep my plan
                  </button>
                </div>
              </div>
            )}

            {/* Feedback after user chooses Yes / No */}
            {topic.lastAttempt.score <= 2 && !pendingSuggestion && decisionFeedback && (
              <div className="mt-5 rounded-lg border border-[#DCD5C9] bg-[#FAF8F4] p-4 text-sm font-medium text-[#131313]">
                {decisionFeedback}
              </div>
            )}

            {/* Note if a revision for this topic is already waiting */}
            {topic.lastAttempt.score <= 2 &&
              !pendingSuggestion &&
              !decisionFeedback &&
              existingRevisionDate && (
                <div className="mt-5 rounded-lg border border-[#E5C98B] bg-[#FFFBEB] p-4 text-sm text-[#92400E]">
                  A 30-minute revision for this topic is already scheduled on{" "}
                  {formatShortDate(existingRevisionDate)}.
                </div>
              )}

            <div className="mt-6 flex flex-col gap-3 border-t border-[#EAE5DC] pt-5 sm:flex-row">
              <button
                type="button"
                onClick={onBackToPlan}
                className="min-h-[46px] flex-1 rounded-lg bg-[#1E3BD8] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#1730B0] sm:flex-none"
              >
                Back to plan
              </button>
              {canRetake && (
                <button
                  type="button"
                  onClick={onStartRetake}
                  className="min-h-[46px] flex-1 rounded-lg border border-[#1E3BD8] bg-[#FFFFFF] px-5 py-2.5 text-sm font-semibold text-[#1E3BD8] transition-colors hover:bg-[#EEF2FF] sm:flex-none"
                >
                  Retake quiz
                </button>
              )}
              <button
                type="button"
                onClick={() => onChangeMode("notes")}
                className="min-h-[46px] flex-1 rounded-lg border border-[#C9C2B6] bg-[#FFFFFF] px-5 py-2.5 text-sm font-semibold text-[#131313] transition-colors hover:bg-[#F7F4EE] sm:flex-none"
              >
                Read notes
              </button>
            </div>
          </section>

          {/* Question-by-Question Review */}
          <section className="rounded-xl border border-[#DCD5C9] bg-[#FFFFFF] p-5 sm:p-8">
            <h2 className="text-xl font-bold text-[#131313]">Answer review</h2>
            <div className="mt-4 divide-y divide-[#EFECE4]">
              {topic.lastAttempt.questions.map((q, idx) => {
                const userAnswerIdx = topic.lastAttempt!.answers[idx];
                const isCorrect = userAnswerIdx === q.correctIndex;
                return (
                  <article key={idx} className="py-5 first:pt-2 last:pb-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="min-w-0 flex-1 text-base font-semibold leading-snug text-[#131313]">
                        <span className="tabular-nums">{idx + 1}.</span> {q.question}
                      </h3>
                      <span
                        className={`shrink-0 text-xs font-semibold whitespace-nowrap ${
                          isCorrect ? "text-[#15803D]" : "text-[#B91C1C]"
                        }`}
                      >
                        {isCorrect ? "Correct" : "Wrong"}
                      </span>
                    </div>

                    <dl className="mt-3 space-y-1.5 text-sm">
                      <div>
                        <dt className="inline font-semibold text-[#4A4843]">Your answer: </dt>
                        <dd
                          className={`inline ${
                            isCorrect ? "text-[#15803D]" : "text-[#B91C1C]"
                          }`}
                        >
                          {q.options[userAnswerIdx] ?? "Not answered"}
                        </dd>
                      </div>
                      {!isCorrect && (
                        <div>
                          <dt className="inline font-semibold text-[#4A4843]">
                            Correct answer:{" "}
                          </dt>
                          <dd className="inline font-medium text-[#15803D]">
                            {q.options[q.correctIndex]}
                          </dd>
                        </div>
                      )}
                      <div>
                        <dt className="inline font-semibold text-[#4A4843]">Explanation: </dt>
                        <dd className="inline text-[#2C2B28]">{q.explanation}</dd>
                      </div>
                    </dl>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
