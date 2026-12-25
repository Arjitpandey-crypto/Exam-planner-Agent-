import type {
  Difficulty,
  ParsedTopic,
  PendingSuggestion,
  QuizQuestion,
  StudyDay,
  StudyPlan,
  StudyTopic,
  TopicStatus,
} from "../types";
import { addLocalDays, diffLocalDays, formatShortDate, getLocalTodayISO } from "./date";

export const SAMPLE_SUBJECT = "Database Management Systems";

export const SAMPLE_SYLLABUS = [
  "Unit 1: Introduction to DBMS, three-level architecture, data independence, ER model",
  "Unit 2: Relational model, keys, relational algebra, SQL queries, joins",
  "Unit 3: Functional dependencies, normalization, 1NF, 2NF, 3NF, BCNF",
  "Unit 4: Transactions, ACID properties, concurrency control, deadlock",
  "Unit 5: Indexing, B+ trees, hashing, database recovery",
].join("\n");

export const DIFFICULTY_MINUTES: Record<Difficulty, number> = {
  Easy: 30,
  Medium: 45,
  Hard: 60,
};

export function createId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Builds the deterministic day-by-day study plan purely in code.
 */
export function buildStudyPlan(params: {
  subject: string;
  syllabus: string;
  examDate: string;
  hoursPerDay: number;
  parsedTopics: ParsedTopic[];
  todayISO?: string;
}): StudyPlan {
  const today = params.todayISO ?? getLocalTodayISO();
  const totalStudyDays = Math.max(1, diffLocalDays(today, params.examDate));

  // Build all study dates strictly from today up to the day BEFORE exam date.
  const allDates: string[] = [];
  for (let i = 0; i < totalStudyDays; i++) {
    allDates.push(addLocalDays(today, i));
  }

  // Revision day rule:
  // >= 7 study days -> last 2 are revision days
  // 3 to 6 study days -> last 1 is revision day
  // 1 or 2 study days -> 0 revision days
  let revisionDayCount = 0;
  if (totalStudyDays >= 7) {
    revisionDayCount = 2;
  } else if (totalStudyDays >= 3) {
    revisionDayCount = 1;
  }

  const learningDayCount = allDates.length - revisionDayCount;

  const days: StudyDay[] = allDates.map((date, idx) => ({
    date,
    type: idx < learningDayCount ? "learning" : "revision",
    topicIds: [],
  }));

  // Compute topic minutes and apply proportional reduction if time is short.
  const rawMinutes = params.parsedTopics.map((t) => DIFFICULTY_MINUTES[t.difficulty]);
  const rawTotal = rawMinutes.reduce((sum, m) => sum + m, 0);
  const capacityMinutes = learningDayCount * params.hoursPerDay * 60;

  let timeWasTight = false;
  let finalMinutes = rawMinutes;

  if (rawTotal > capacityMinutes && rawTotal > 0) {
    timeWasTight = true;
    const ratio = capacityMinutes / rawTotal;
    finalMinutes = rawMinutes.map((m) => {
      const scaled = Math.round((m * ratio) / 5) * 5;
      return Math.max(10, scaled);
    });
  }

  const totalMinutes = finalMinutes.reduce((sum, m) => sum + m, 0);

  // Spread topics evenly in syllabus order:
  // day index = floor(minutes of all earlier topics / total minutes * number of learning days)
  let earlierMinutes = 0;
  const topics: StudyTopic[] = params.parsedTopics.map((pt, idx) => {
    const minutes = finalMinutes[idx];
    const rawDayIndex =
      totalMinutes > 0
        ? Math.floor((earlierMinutes / totalMinutes) * learningDayCount)
        : 0;
    const dayIndex = Math.min(learningDayCount - 1, Math.max(0, rawDayIndex));
    earlierMinutes += minutes;

    const topicId = createId("topic");
    days[dayIndex].topicIds.push(topicId);

    return {
      id: topicId,
      title: pt.title,
      unit: pt.unit,
      difficulty: pt.difficulty,
      minutes,
      scheduledDate: days[dayIndex].date,
      status: "Not started",
      missedConcepts: [],
    };
  });

  return {
    subject: params.subject.trim(),
    syllabus: params.syllabus.trim(),
    examDate: params.examDate,
    createdDate: today,
    hoursPerDay: params.hoursPerDay,
    timeWasTight,
    days,
    topics,
    revisions: [],
    activity: [],
  };
}

/**
 * Shuffles options for every question in code while keeping correctIndex accurate.
 */
export function shuffleQuizOptions(questions: QuizQuestion[]): QuizQuestion[] {
  return questions.map((q) => {
    const indexed = q.options.map((text, idx) => ({
      text,
      isCorrect: idx === q.correctIndex,
    }));

    // Fisher-Yates shuffle
    for (let i = indexed.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = indexed[i];
      indexed[i] = indexed[j];
      indexed[j] = tmp;
    }

    const newCorrectIndex = indexed.findIndex((item) => item.isCorrect);

    return {
      question: q.question,
      options: indexed.map((item) => item.text),
      correctIndex: newCorrectIndex >= 0 ? newCorrectIndex : 0,
      explanation: q.explanation,
      concept: q.concept,
    };
  });
}

/**
 * Scores a submitted quiz in code and derives the new topic status.
 */
export function scoreQuiz(
  questions: QuizQuestion[],
  answers: number[]
): {
  score: number;
  status: TopicStatus;
  missedConcepts: string[];
} {
  let score = 0;
  const missedSet = new Set<string>();

  questions.forEach((q, idx) => {
    if (answers[idx] === q.correctIndex) {
      score += 1;
    } else if (q.concept.trim()) {
      missedSet.add(q.concept.trim());
    }
  });

  let status: TopicStatus = "Weak";
  if (score >= 4) {
    status = "Strong";
  } else if (score === 3) {
    status = "Okay";
  }

  return {
    score,
    status,
    missedConcepts: Array.from(missedSet),
  };
}

/**
 * Computes planned minutes on a given date (topics + waiting revision items).
 */
export function getDayTotalMinutes(plan: StudyPlan, dateISO: string): number {
  const day = plan.days.find((d) => d.date === dateISO);
  if (!day) return 0;

  const topicMap = new Map(plan.topics.map((t) => [t.id, t]));
  const topicMinutes = day.topicIds.reduce((sum, id) => {
    const t = topicMap.get(id);
    return sum + (t ? t.minutes : 0);
  }, 0);

  const revisionMinutes = plan.revisions
    .filter((r) => r.date === dateISO && r.status === "waiting")
    .reduce((sum, r) => sum + r.minutes, 0);

  return topicMinutes + revisionMinutes;
}

/**
 * Checks whether a topic already has a waiting agent revision item.
 */
export function getWaitingRevisionForTopic(plan: StudyPlan, topicId: string) {
  return plan.revisions.find((r) => r.topicId === topicId && r.status === "waiting") ?? null;
}

/**
 * Picks the best date for an agent-suggested 30-minute revision:
 * Look at the next 3 dates after today that are strictly before the exam.
 * Choose the one with the fewest planned minutes (ties go to the earlier date).
 * If there is no such date, choose today.
 */
export function pickRevisionDate(plan: StudyPlan, todayISO?: string): string {
  const today = todayISO ?? getLocalTodayISO();
  const candidates: string[] = [];

  for (let offset = 1; offset <= 3; offset++) {
    const candidate = addLocalDays(today, offset);
    if (diffLocalDays(candidate, plan.examDate) > 0) {
      candidates.push(candidate);
    }
  }

  if (candidates.length === 0) {
    // Ensure today exists in plan; otherwise fall back to last study day.
    const todayInPlan = plan.days.find((d) => d.date === today);
    if (todayInPlan) return today;
    return plan.days[plan.days.length - 1]?.date ?? today;
  }

  let bestDate = candidates[0];
  let bestMinutes = getDayTotalMinutes(plan, bestDate);

  for (let i = 1; i < candidates.length; i++) {
    const c = candidates[i];
    const mins = getDayTotalMinutes(plan, c);
    // Strict less-than ensures ties keep the earlier date.
    if (mins < bestMinutes) {
      bestDate = c;
      bestMinutes = mins;
    }
  }

  return bestDate;
}

/**
 * Builds the exact structured suggestion object shown to the user after a weak score.
 */
export function buildAgentSuggestion(params: {
  plan: StudyPlan;
  topic: StudyTopic;
  score: number;
  missedConcepts: string[];
  todayISO?: string;
}): PendingSuggestion {
  const targetDate = pickRevisionDate(params.plan, params.todayISO);
  const formattedDate = formatShortDate(targetDate);
  const missedText =
    params.missedConcepts.length > 0
      ? params.missedConcepts.join(", ")
      : "key concepts in this topic";

  return {
    topicId: params.topic.id,
    topicTitle: params.topic.title,
    score: params.score,
    missedConcepts: params.missedConcepts,
    targetDate,
    noticed: `You scored ${params.score} out of 5 in ${params.topic.title}. You missed: ${missedText}.`,
    suggestion: `Add a 30-minute revision of ${params.topic.title} on ${formattedDate}.`,
    question: "Should I update your plan?",
  };
}

/**
 * Returns topics for a revision day: Weak and Not started first, then Okay.
 */
export function getRevisionDayTopics(plan: StudyPlan): StudyTopic[] {
  const priority: StudyTopic[] = [];
  const okay: StudyTopic[] = [];

  for (const topic of plan.topics) {
    if (topic.status === "Weak" || topic.status === "Not started") {
      priority.push(topic);
    } else if (topic.status === "Okay") {
      okay.push(topic);
    }
  }

  // Show Weak before Not started within the first group for clearer focus.
  priority.sort((a, b) => {
    if (a.status === b.status) return 0;
    return a.status === "Weak" ? -1 : 1;
  });

  return [...priority, ...okay];
}

/**
 * Counts how many topics are done (Okay or Strong).
 */
export function getProgressStats(plan: StudyPlan): {
  done: number;
  total: number;
  percent: number;
} {
  const total = plan.topics.length;
  const done = plan.topics.filter(
    (t) => t.status === "Okay" || t.status === "Strong"
  ).length;
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;
  return { done, total, percent };
}
