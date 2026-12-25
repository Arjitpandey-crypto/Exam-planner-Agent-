import type { StudyPlan } from "../types";

const STORAGE_KEY = "exam_planner_agent_plan_v1";

let inMemoryPlan: StudyPlan | null = null;
let storageAvailable: boolean | null = null;

function canUseLocalStorage(): boolean {
  if (storageAvailable !== null) return storageAvailable;
  try {
    const testKey = "__epa_test__";
    window.localStorage.setItem(testKey, "1");
    window.localStorage.removeItem(testKey);
    storageAvailable = true;
    return true;
  } catch {
    storageAvailable = false;
    return false;
  }
}

export function loadPlan(): StudyPlan | null {
  if (canUseLocalStorage()) {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return inMemoryPlan;
      const parsed = JSON.parse(raw) as StudyPlan;
      if (
        parsed &&
        typeof parsed.subject === "string" &&
        typeof parsed.examDate === "string" &&
        Array.isArray(parsed.days) &&
        Array.isArray(parsed.topics)
      ) {
        parsed.revisions = Array.isArray(parsed.revisions) ? parsed.revisions : [];
        parsed.activity = Array.isArray(parsed.activity) ? parsed.activity : [];
        inMemoryPlan = parsed;
        return parsed;
      }
    } catch {
      return inMemoryPlan;
    }
  }
  return inMemoryPlan;
}

export function savePlan(plan: StudyPlan): void {
  inMemoryPlan = plan;
  if (canUseLocalStorage()) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(plan));
    } catch {
      // Keep working smoothly in memory when storage is blocked or full.
      storageAvailable = false;
    }
  }
}

export function clearPlan(): void {
  inMemoryPlan = null;
  if (canUseLocalStorage()) {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      storageAvailable = false;
    }
  }
}
