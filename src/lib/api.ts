import type { Difficulty, ParsedTopic, QuizQuestion, TopicNotes } from "../types";

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly isRateLimit: boolean;

  constructor(message: string, status: number, isRateLimit = false) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.isRateLimit = isRateLimit;
  }
}

async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiClientError(
      "Could not reach the server. Check your internet connection and try again.",
      0,
      false
    );
  }

  let data: Record<string, unknown> | null = null;
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    data = null;
  }

  if (!response.ok) {
    const isRateLimit =
      response.status === 429 || (data !== null && data.code === "RATE_LIMIT");
    const message =
      isRateLimit
        ? "The free limit is reached for now. Wait one minute and try again."
        : data && typeof data.error === "string" && data.error.trim()
        ? data.error
        : "Something went wrong. Please try again.";
    throw new ApiClientError(message, response.status, isRateLimit);
  }

  if (!data) {
    throw new ApiClientError("Received an empty response. Please try again.", 502, false);
  }

  return data as T;
}

export async function parseSyllabusApi(params: {
  subject: string;
  syllabus: string;
}): Promise<{ isSyllabus: boolean; topics: ParsedTopic[] }> {
  return postJson<{ isSyllabus: boolean; topics: ParsedTopic[] }>("/api/parse-syllabus", {
    subject: params.subject,
    syllabus: params.syllabus,
  });
}

export async function fetchTopicContentApi(params: {
  subject: string;
  topicTitle: string;
  unit: string;
  difficulty: Difficulty;
}): Promise<{ notes: TopicNotes; quiz: QuizQuestion[] }> {
  return postJson<{ notes: TopicNotes; quiz: QuizQuestion[] }>("/api/topic-content", {
    subject: params.subject,
    topicTitle: params.topicTitle,
    unit: params.unit,
    difficulty: params.difficulty,
  });
}

export async function fetchRetakeQuizApi(params: {
  subject: string;
  topicTitle: string;
  unit: string;
  missedConcepts: string[];
}): Promise<{ quiz: QuizQuestion[] }> {
  return postJson<{ quiz: QuizQuestion[] }>("/api/retake-quiz", {
    subject: params.subject,
    topicTitle: params.topicTitle,
    unit: params.unit,
    missedConcepts: params.missedConcepts,
  });
}
