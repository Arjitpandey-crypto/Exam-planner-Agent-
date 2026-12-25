import { useState } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import type { RevisionItem, StudyPlan, StudyTopic } from "../types";
import {
  diffLocalDays,
  formatActivityTime,
  formatShortDate,
  getLocalTodayISO,
} from "../lib/date";
import {
  getDayTotalMinutes,
  getProgressStats,
  getRevisionDayTopics,
} from "../lib/planner";
import { StatusLabel } from "./StatusLabel";

interface PlanScreenProps {
  plan: StudyPlan;
  onStudyTopic: (topicId: string) => void;
  onRetakeFromRevision: (revision: RevisionItem) => void;
  onStartOver: () => void;
}

export function PlanScreen({
  plan,
  onStudyTopic,
  onRetakeFromRevision,
  onStartOver,
}: PlanScreenProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const todayISO = getLocalTodayISO();
  const daysLeft = diffLocalDays(todayISO, plan.examDate);
  const progress = getProgressStats(plan);
  const topicMap = new Map<string, StudyTopic>(plan.topics.map((t) => [t.id, t]));
  const revisionDayTopics = getRevisionDayTopics(plan);

  const daysLeftLabel =
    daysLeft > 1
      ? `${daysLeft} days left`
      : daysLeft === 1
      ? "1 day left"
      : daysLeft === 0
      ? "Exam today"
      : "Exam date passed";

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      {/* Top Plan Summary */}
      <section className="rounded-xl border border-[#DCD5C9] bg-[#FFFFFF] p-5 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-medium text-[#1E3BD8]">Exam Planner Agent</p>
            <h1 className="mt-1 break-words text-2xl font-bold tracking-tight text-[#131313] sm:text-3xl">
              {plan.subject}
            </h1>
            <p className="mt-1.5 text-sm text-[#4A4843] tabular-nums">
              <span>{daysLeftLabel}</span>
              <span aria-hidden="true" className="mx-2 text-[#B8B1A5]">
                ·
              </span>
              <span>Exam on {formatShortDate(plan.examDate)}</span>
              <span aria-hidden="true" className="mx-2 text-[#B8B1A5]">
                ·
              </span>
              <span>
                {plan.hoursPerDay} {plan.hoursPerDay === 1 ? "hr" : "hrs"}/day
              </span>
            </p>
          </div>

          <div className="shrink-0">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#C9C2B6] bg-[#FFFFFF] px-4 py-2 text-sm font-semibold text-[#131313] whitespace-nowrap transition-colors hover:bg-[#F7F4EE]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Start over
              </button>
            ) : (
              <div
                role="alertdialog"
                aria-labelledby="reset-dialog-title"
                className="rounded-lg border border-[#E5B8B8] bg-[#FDF2F2] p-3.5 text-sm"
              >
                <p id="reset-dialog-title" className="font-semibold text-[#991B1B]">
                  Delete this plan?
                </p>
                <p className="mt-0.5 text-xs text-[#7F1D1D]">
                  This clears your schedule, notes, quiz scores, and activity.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onStartOver}
                    className="min-h-[40px] rounded-md bg-[#B91C1C] px-3.5 py-1.5 text-sm font-semibold text-[#FFFFFF] whitespace-nowrap transition-colors hover:bg-[#991B1B]"
                  >
                    Yes, delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[40px] rounded-md border border-[#C9C2B6] bg-[#FFFFFF] px-3.5 py-1.5 text-sm font-semibold text-[#131313] whitespace-nowrap transition-colors hover:bg-[#F7F4EE]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-6 border-t border-[#EAE5DC] pt-5">
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <span className="font-semibold text-[#131313] tabular-nums">
              {progress.done} of {progress.total} topics done
            </span>
            <span className="text-xs text-[#57544D] tabular-nums">
              {progress.percent}% complete
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={progress.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${progress.done} of ${progress.total} topics done`}
            className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#ECE7DD]"
          >
            <div
              className="h-full rounded-full bg-[#1E3BD8] transition-all duration-300"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-[#57544D]">
            A topic counts as done when its status is Okay or Strong.
          </p>
        </div>

        {plan.timeWasTight && (
          <div className="mt-5 rounded-lg border border-[#E5C98B] bg-[#FFFBEB] px-4 py-3 text-sm text-[#92400E]">
            Your time is short for this syllabus, so each topic gets less time. Add more
            hours if you can.
          </div>
        )}
      </section>

      {/* Day-by-Day Study Schedule */}
      <section aria-labelledby="schedule-heading" className="mt-10">
        <div className="mb-4 flex items-baseline justify-between gap-2">
          <h2 id="schedule-heading" className="text-xl font-bold text-[#131313]">
            Study schedule
          </h2>
          <span className="text-sm text-[#57544D] tabular-nums">
            {plan.days.length} {plan.days.length === 1 ? "day" : "days"}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {plan.days.map((day) => {
            const isToday = day.date === todayISO;
            const totalMinutes = getDayTotalMinutes(plan, day.date);
            const dayRevisions = plan.revisions.filter((r) => r.date === day.date);
            const dayTopics = day.topicIds
              .map((id) => topicMap.get(id))
              .filter((t): t is StudyTopic => Boolean(t));

            return (
              <article
                key={day.date}
                className={`flex min-w-0 flex-col overflow-hidden rounded-xl bg-[#FFFFFF] ${
                  isToday
                    ? "border-2 border-[#1E3BD8]"
                    : "border border-[#DCD5C9]"
                }`}
              >
                <header
                  className={`flex items-baseline justify-between gap-3 px-4 py-3.5 sm:px-5 ${
                    isToday
                      ? "bg-[#1E3BD8] text-[#FFFFFF]"
                      : "border-b border-[#EAE5DC] bg-[#FAF8F4] text-[#131313]"
                  }`}
                >
                  <div className="min-w-0">
                    <h3 className="text-base font-bold tabular-nums">
                      {formatShortDate(day.date)}
                    </h3>
                    <p
                      className={`text-xs ${
                        isToday ? "text-[#DCE3FF]" : "text-[#57544D]"
                      }`}
                    >
                      {isToday ? "Today" : day.type === "revision" ? "Revision day" : "Learning day"}
                      {isToday && day.type === "revision" ? " · Revision day" : ""}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-sm font-semibold tabular-nums whitespace-nowrap ${
                      isToday ? "text-[#FFFFFF]" : "text-[#3D3B36]"
                    }`}
                  >
                    {totalMinutes} min
                  </span>
                </header>

                <div className="flex-1 divide-y divide-[#EFECE4] px-4 sm:px-5">
                  {day.type === "learning" ? (
                    <>
                      {dayTopics.map((topic) => (
                        <div
                          key={topic.id}
                          className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="break-words text-base font-semibold leading-snug text-[#131313]">
                              {topic.title}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#57544D]">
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
                              <StatusLabel status={topic.status} />
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => onStudyTopic(topic.id)}
                            className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#1E3BD8] px-4 py-2 text-sm font-semibold text-[#FFFFFF] whitespace-nowrap transition-colors hover:bg-[#1730B0] sm:w-auto"
                          >
                            Study
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      ))}

                      {dayRevisions.map((rev) => (
                        <div
                          key={rev.id}
                          className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="break-words text-base font-semibold leading-snug text-[#131313]">
                              {rev.topicTitle}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#57544D]">
                              <span className="font-semibold text-[#1E3BD8]">
                                Added by agent
                              </span>
                              <span aria-hidden="true" className="text-[#B8B1A5]">
                                ·
                              </span>
                              <span className="tabular-nums">{rev.minutes} min</span>
                              <span aria-hidden="true" className="text-[#B8B1A5]">
                                ·
                              </span>
                              <span
                                className={`font-semibold ${
                                  rev.status === "done"
                                    ? "text-[#15803D]"
                                    : "text-[#B45309]"
                                }`}
                              >
                                {rev.status === "done" ? "Done" : "Revision waiting"}
                              </span>
                            </div>
                          </div>

                          {rev.status === "waiting" ? (
                            <button
                              type="button"
                              onClick={() => onRetakeFromRevision(rev)}
                              className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center rounded-lg border border-[#1E3BD8] bg-[#FFFFFF] px-4 py-2 text-sm font-semibold text-[#1E3BD8] whitespace-nowrap transition-colors hover:bg-[#EEF2FF] sm:w-auto"
                            >
                              Retake quiz
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onStudyTopic(rev.topicId)}
                              className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center rounded-lg border border-[#C9C2B6] bg-[#FFFFFF] px-4 py-2 text-sm font-semibold text-[#131313] whitespace-nowrap transition-colors hover:bg-[#F7F4EE] sm:w-auto"
                            >
                              Review notes
                            </button>
                          )}
                        </div>
                      ))}

                      {dayTopics.length === 0 && dayRevisions.length === 0 && (
                        <p className="py-6 text-sm text-[#57544D]">
                          Light day. Revise or rest.
                        </p>
                      )}
                    </>
                  ) : (
                    <>
                      {dayRevisions.map((rev) => (
                        <div
                          key={rev.id}
                          className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="break-words text-base font-semibold leading-snug text-[#131313]">
                              {rev.topicTitle}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#57544D]">
                              <span className="font-semibold text-[#1E3BD8]">
                                Added by agent
                              </span>
                              <span aria-hidden="true" className="text-[#B8B1A5]">
                                ·
                              </span>
                              <span className="tabular-nums">{rev.minutes} min</span>
                              <span aria-hidden="true" className="text-[#B8B1A5]">
                                ·
                              </span>
                              <span
                                className={`font-semibold ${
                                  rev.status === "done"
                                    ? "text-[#15803D]"
                                    : "text-[#B45309]"
                                }`}
                              >
                                {rev.status === "done" ? "Done" : "Revision waiting"}
                              </span>
                            </div>
                          </div>

                          {rev.status === "waiting" ? (
                            <button
                              type="button"
                              onClick={() => onRetakeFromRevision(rev)}
                              className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center rounded-lg border border-[#1E3BD8] bg-[#FFFFFF] px-4 py-2 text-sm font-semibold text-[#1E3BD8] whitespace-nowrap transition-colors hover:bg-[#EEF2FF] sm:w-auto"
                            >
                              Retake quiz
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onStudyTopic(rev.topicId)}
                              className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center rounded-lg border border-[#C9C2B6] bg-[#FFFFFF] px-4 py-2 text-sm font-semibold text-[#131313] whitespace-nowrap transition-colors hover:bg-[#F7F4EE] sm:w-auto"
                            >
                              Review notes
                            </button>
                          )}
                        </div>
                      ))}

                      {revisionDayTopics.length > 0 ? (
                        <div className="py-4">
                          <p className="text-xs font-semibold text-[#57544D]">
                            No new topics. Weak and Not started first, then Okay.
                          </p>
                          <ul className="mt-2 divide-y divide-[#EFECE4]">
                            {revisionDayTopics.map((topic) => (
                              <li
                                key={topic.id}
                                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="break-words text-sm font-semibold text-[#131313]">
                                    {topic.title}
                                  </p>
                                  <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-[#57544D]">
                                    {topic.unit && (
                                      <>
                                        <span>{topic.unit}</span>
                                        <span aria-hidden="true" className="text-[#B8B1A5]">
                                          ·
                                        </span>
                                      </>
                                    )}
                                    <StatusLabel status={topic.status} />
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onStudyTopic(topic.id)}
                                  className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center rounded-lg border border-[#C9C2B6] bg-[#FFFFFF] px-4 py-2 text-sm font-semibold text-[#131313] whitespace-nowrap transition-colors hover:bg-[#F7F4EE] sm:w-auto"
                                >
                                  Study
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ) : (
                        <p className="py-6 text-sm text-[#15803D] font-medium">
                          All topics are Strong. Do a light skim before your exam.
                        </p>
                      )}
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Agent Activity Log */}
      <section aria-labelledby="activity-heading" className="mt-12">
        <h2 id="activity-heading" className="text-xl font-bold text-[#131313]">
          Agent activity
        </h2>

        <div className="mt-4 rounded-xl border border-[#DCD5C9] bg-[#FFFFFF]">
          {plan.activity.length === 0 ? (
            <p className="p-5 text-sm text-[#57544D]">
              No agent activity yet. Finish a topic quiz and the agent will record what it
              noticed, what it suggested, and what you chose.
            </p>
          ) : (
            <ul className="divide-y divide-[#EAE5DC]">
              {plan.activity.map((entry) => (
                <li key={entry.id} className="p-5 text-sm">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-semibold text-[#131313]">{entry.topicTitle}</span>
                    <span className="text-xs text-[#57544D] tabular-nums">
                      {formatActivityTime(entry.timestamp)}
                    </span>
                  </div>
                  <dl className="mt-2.5 space-y-1.5 text-[#3D3B36]">
                    <div>
                      <dt className="inline font-semibold text-[#131313]">Noticed: </dt>
                      <dd className="inline">{entry.noticed}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-[#131313]">Suggested: </dt>
                      <dd className="inline">{entry.suggestion}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-[#131313]">Choice: </dt>
                      <dd
                        className={`inline font-medium ${
                          entry.outcome === "accepted"
                            ? "text-[#1E3BD8]"
                            : entry.outcome === "kept_on_track" ||
                              entry.outcome === "revision_done"
                            ? "text-[#15803D]"
                            : "text-[#4A4843]"
                        }`}
                      >
                        {entry.choice}
                      </dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  );
}
