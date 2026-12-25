import { useEffect, useState } from "react";
import type {
  AgentActivityEntry,
  PendingSuggestion,
  QuizQuestion,
  RevisionItem,
  SetupDraft,
  StudyPlan,
} from "./types";
import {
  fetchRetakeQuizApi,
  fetchTopicContentApi,
  parseSyllabusApi,
} from "./lib/api";
import { formatShortDate } from "./lib/date";
import {
  buildAgentSuggestion,
  buildStudyPlan,
  createId,
  getWaitingRevisionForTopic,
  scoreQuiz,
  shuffleQuizOptions,
} from "./lib/planner";
import { clearPlan, loadPlan, savePlan } from "./lib/storage";
import { Footer } from "./components/Footer";
import { SetupScreen } from "./components/SetupScreen";
import { PlanScreen } from "./components/PlanScreen";
import { TopicScreen } from "./components/TopicScreen";
import type { TopicViewMode } from "./components/TopicScreen";

const EMPTY_DRAFT: SetupDraft = {
  subject: "",
  syllabus: "",
  examDate: "",
  hoursPerDay: 2,
};

export default function App() {
  const [plan, setPlan] = useState<StudyPlan | null>(() => loadPlan());
  const [draft, setDraft] = useState<SetupDraft>(EMPTY_DRAFT);

  // Setup request state
  const [isMakingPlan, setIsMakingPlan] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);

  // Topic navigation & request state
  const [activeTopicId, setActiveTopicId] = useState<string | null>(null);
  const [topicMode, setTopicMode] = useState<TopicViewMode>("notes");
  const [isLoadingContent, setIsLoadingContent] = useState(false);
  const [isLoadingRetake, setIsLoadingRetake] = useState(false);
  const [topicError, setTopicError] = useState<string | null>(null);
  const [loadingText, setLoadingText] = useState("Writing your notes and quiz...");

  // Agent state for the current quiz result view
  const [pendingSuggestion, setPendingSuggestion] =
    useState<PendingSuggestion | null>(null);
  const [decisionFeedback, setDecisionFeedback] = useState<string | null>(null);
  const [clearedRevisionNotice, setClearedRevisionNotice] = useState(false);
  const [activeRevisionId, setActiveRevisionId] = useState<string | null>(null);

  // Keep plan persisted whenever it changes
  useEffect(() => {
    if (plan) {
      savePlan(plan);
    }
  }, [plan]);

  const activeTopic =
    plan && activeTopicId
      ? plan.topics.find((t) => t.id === activeTopicId) ?? null
      : null;

  const updatePlan = (updater: (current: StudyPlan) => StudyPlan) => {
    setPlan((current) => {
      if (!current) return current;
      const updated = updater(current);
      savePlan(updated);
      return updated;
    });
  };

  const handleMakePlan = async (submittedDraft: SetupDraft) => {
    if (isMakingPlan) return;
    setIsMakingPlan(true);
    setSetupError(null);

    try {
      const result = await parseSyllabusApi({
        subject: submittedDraft.subject,
        syllabus: submittedDraft.syllabus,
      });

      if (!result.isSyllabus) {
        setSetupError(
          "This does not look like a syllabus. Please paste the topics or units of one subject."
        );
        return;
      }

      const newPlan = buildStudyPlan({
        subject: submittedDraft.subject,
        syllabus: submittedDraft.syllabus,
        examDate: submittedDraft.examDate,
        hoursPerDay: submittedDraft.hoursPerDay,
        parsedTopics: result.topics,
      });

      savePlan(newPlan);
      setPlan(newPlan);
      setActiveTopicId(null);
      setPendingSuggestion(null);
      setDecisionFeedback(null);
      setActiveRevisionId(null);
      window.scrollTo({ top: 0, behavior: "auto" });
    } catch (err) {
      setSetupError(
        err instanceof Error
          ? err.message
          : "Could not make your plan right now. Please try again."
      );
    } finally {
      setIsMakingPlan(false);
    }
  };

  const handleStartOver = () => {
    clearPlan();
    setPlan(null);
    setActiveTopicId(null);
    setPendingSuggestion(null);
    setDecisionFeedback(null);
    setClearedRevisionNotice(false);
    setActiveRevisionId(null);
    setSetupError(null);
    setTopicError(null);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const loadTopicContent = async (currentPlan: StudyPlan, topicId: string) => {
    const topic = currentPlan.topics.find((t) => t.id === topicId);
    if (!topic) return;

    setIsLoadingContent(true);
    setLoadingText("Writing your notes and quiz...");
    setTopicError(null);

    try {
      const data = await fetchTopicContentApi({
        subject: currentPlan.subject,
        topicTitle: topic.title,
        unit: topic.unit,
        difficulty: topic.difficulty,
      });

      const shuffled = shuffleQuizOptions(data.quiz);

      updatePlan((prev) => ({
        ...prev,
        topics: prev.topics.map((t) =>
          t.id === topicId
            ? {
                ...t,
                content: {
                  notes: data.notes,
                  initialQuiz: data.quiz,
                },
                activeQuiz: shuffled,
                activeQuizIsRetake: false,
              }
            : t
        ),
      }));
    } catch (err) {
      setTopicError(
        err instanceof Error
          ? err.message
          : "Could not load notes and quiz. Please try again."
      );
    } finally {
      setIsLoadingContent(false);
    }
  };

  const handleStudyTopic = (topicId: string) => {
    if (!plan) return;
    const topic = plan.topics.find((t) => t.id === topicId);
    if (!topic) return;

    setActiveTopicId(topicId);
    setActiveRevisionId(null);
    setTopicMode("notes");
    setTopicError(null);
    setPendingSuggestion(null);
    setDecisionFeedback(null);
    setClearedRevisionNotice(false);
    window.scrollTo({ top: 0, behavior: "auto" });

    // Only call Gemini when this topic has no cached notes/quiz yet.
    if (!topic.content) {
      void loadTopicContent(plan, topicId);
    }
  };

  const triggerRetakeQuiz = async (
    currentPlan: StudyPlan,
    topicId: string,
    revisionId: string | null
  ) => {
    const topic = currentPlan.topics.find((t) => t.id === topicId);
    if (!topic) return;

    setActiveTopicId(topicId);
    setActiveRevisionId(revisionId);
    setTopicError(null);
    setPendingSuggestion(null);
    setDecisionFeedback(null);
    setClearedRevisionNotice(false);
    setIsLoadingRetake(true);
    setLoadingText("Writing 5 new quiz questions...");
    window.scrollTo({ top: 0, behavior: "auto" });

    try {
      // Ensure notes exist if the student somehow jumps directly to retake.
      if (!topic.content) {
        const contentData = await fetchTopicContentApi({
          subject: currentPlan.subject,
          topicTitle: topic.title,
          unit: topic.unit,
          difficulty: topic.difficulty,
        });
        const shuffledInitial = shuffleQuizOptions(contentData.quiz);
        updatePlan((prev) => ({
          ...prev,
          topics: prev.topics.map((t) =>
            t.id === topicId
              ? {
                  ...t,
                  content: {
                    notes: contentData.notes,
                    initialQuiz: contentData.quiz,
                  },
                  activeQuiz: shuffledInitial,
                  activeQuizIsRetake: false,
                }
              : t
          ),
        }));
      }

      const retakeData = await fetchRetakeQuizApi({
        subject: currentPlan.subject,
        topicTitle: topic.title,
        unit: topic.unit,
        missedConcepts: topic.missedConcepts,
      });

      const shuffledRetake = shuffleQuizOptions(retakeData.quiz);

      updatePlan((prev) => ({
        ...prev,
        topics: prev.topics.map((t) =>
          t.id === topicId
            ? {
                ...t,
                activeQuiz: shuffledRetake,
                activeQuizIsRetake: true,
              }
            : t
        ),
      }));

      setTopicMode("quiz");
    } catch (err) {
      setTopicError(
        err instanceof Error
          ? err.message
          : "Could not write a new quiz right now. Please try again."
      );
    } finally {
      setIsLoadingRetake(false);
    }
  };

  const handleRetakeFromRevision = (revision: RevisionItem) => {
    if (!plan) return;
    void triggerRetakeQuiz(plan, revision.topicId, revision.id);
  };

  const handleStartQuiz = () => {
    if (!plan || !activeTopic) return;
    // Shuffle fresh options when starting a non-retake quiz attempt from notes.
    if (activeTopic.content && !activeTopic.activeQuizIsRetake) {
      const reshuffled = shuffleQuizOptions(activeTopic.content.initialQuiz);
      updatePlan((prev) => ({
        ...prev,
        topics: prev.topics.map((t) =>
          t.id === activeTopic.id ? { ...t, activeQuiz: reshuffled } : t
        ),
      }));
    }
    setPendingSuggestion(null);
    setDecisionFeedback(null);
    setClearedRevisionNotice(false);
    setTopicMode("quiz");
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const handleStartRetake = () => {
    if (!plan || !activeTopic || isLoadingRetake) return;
    void triggerRetakeQuiz(plan, activeTopic.id, activeRevisionId);
  };

  const handleSubmitQuiz = (questions: QuizQuestion[], answers: number[]) => {
    if (!plan || !activeTopic) return;

    const { score, status, missedConcepts } = scoreQuiz(questions, answers);
    const nowISO = new Date().toISOString();

    const updatedTopic = {
      ...activeTopic,
      status,
      missedConcepts,
      lastAttempt: {
        questions,
        answers,
        score,
        missedConcepts,
        submittedAt: nowISO,
        isRetake: Boolean(activeTopic.activeQuizIsRetake),
      },
    };

    const nextTopics = plan.topics.map((t) =>
      t.id === activeTopic.id ? updatedTopic : t
    );

    let nextRevisions = [...plan.revisions];
    const nextActivity = [...plan.activity];
    let didClearRevision = false;
    let suggestionToShow: PendingSuggestion | null = null;

    if (score >= 3) {
      // Mark any waiting revision for this topic as done.
      nextRevisions = nextRevisions.map((r) => {
        if (r.topicId === activeTopic.id && r.status === "waiting") {
          didClearRevision = true;
          return { ...r, status: "done", completedAt: nowISO };
        }
        return r;
      });

      const entry: AgentActivityEntry = {
        id: createId("act"),
        timestamp: nowISO,
        topicId: activeTopic.id,
        topicTitle: activeTopic.title,
        noticed: `You scored ${score} out of 5 in ${activeTopic.title}.`,
        suggestion: didClearRevision
          ? "No extra revision needed. Marked your waiting revision as done."
          : "No plan change needed. This topic is on track.",
        choice: "Plan kept unchanged",
        outcome: didClearRevision ? "revision_done" : "kept_on_track",
      };
      nextActivity.unshift(entry);

      setPendingSuggestion(null);
      setDecisionFeedback(null);
      setClearedRevisionNotice(didClearRevision);
      setActiveRevisionId(null);
    } else {
      // If retaking directly from a waiting revision item and scoring <= 2,
      // mark that attempted revision as done so the agent can suggest a fresh one.
      if (activeRevisionId) {
        nextRevisions = nextRevisions.map((r) =>
          r.id === activeRevisionId && r.status === "waiting"
            ? { ...r, status: "done", completedAt: nowISO }
            : r
        );
      }

      const planForCheck: StudyPlan = {
        ...plan,
        topics: nextTopics,
        revisions: nextRevisions,
      };

      const existingWaiting = getWaitingRevisionForTopic(
        planForCheck,
        activeTopic.id
      );

      if (existingWaiting) {
        // Enforce: only one waiting revision per topic at a time.
        setPendingSuggestion(null);
        setDecisionFeedback(null);
        setClearedRevisionNotice(false);
        const entry: AgentActivityEntry = {
          id: createId("act"),
          timestamp: nowISO,
          topicId: activeTopic.id,
          topicTitle: activeTopic.title,
          noticed: `You scored ${score} out of 5 in ${activeTopic.title}.`,
          suggestion: `Revision already scheduled on ${formatShortDate(
            existingWaiting.date
          )}.`,
          choice: "No duplicate revision added",
          outcome: "already_scheduled",
        };
        nextActivity.unshift(entry);
      } else {
        suggestionToShow = buildAgentSuggestion({
          plan: planForCheck,
          topic: updatedTopic,
          score,
          missedConcepts,
        });
        setPendingSuggestion(suggestionToShow);
        setDecisionFeedback(null);
        setClearedRevisionNotice(false);
      }
      setActiveRevisionId(null);
    }

    const updatedPlan: StudyPlan = {
      ...plan,
      topics: nextTopics,
      revisions: nextRevisions,
      activity: nextActivity,
    };
    savePlan(updatedPlan);
    setPlan(updatedPlan);
    setTopicMode("results");
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const handleAcceptSuggestion = () => {
    if (!plan || !pendingSuggestion) return;

    const nowISO = new Date().toISOString();
    const newRevision: RevisionItem = {
      id: createId("rev"),
      topicId: pendingSuggestion.topicId,
      topicTitle: pendingSuggestion.topicTitle,
      date: pendingSuggestion.targetDate,
      minutes: 30,
      status: "waiting",
      createdAt: nowISO,
    };

    const entry: AgentActivityEntry = {
      id: createId("act"),
      timestamp: nowISO,
      topicId: pendingSuggestion.topicId,
      topicTitle: pendingSuggestion.topicTitle,
      noticed: pendingSuggestion.noticed,
      suggestion: pendingSuggestion.suggestion,
      choice: "Accepted — added 30-minute revision to plan",
      outcome: "accepted",
    };

    updatePlan((prev) => {
      // Extra guard: never allow two waiting revisions for the same topic.
      if (getWaitingRevisionForTopic(prev, pendingSuggestion.topicId)) {
        return prev;
      }
      return {
        ...prev,
        revisions: [...prev.revisions, newRevision],
        activity: [entry, ...prev.activity],
      };
    });

    setDecisionFeedback(
      `Plan updated. A 30-minute revision of ${pendingSuggestion.topicTitle} was added on ${formatShortDate(
        pendingSuggestion.targetDate
      )}.`
    );
    setPendingSuggestion(null);
  };

  const handleDeclineSuggestion = () => {
    if (!plan || !pendingSuggestion) return;

    const nowISO = new Date().toISOString();
    const entry: AgentActivityEntry = {
      id: createId("act"),
      timestamp: nowISO,
      topicId: pendingSuggestion.topicId,
      topicTitle: pendingSuggestion.topicTitle,
      noticed: pendingSuggestion.noticed,
      suggestion: pendingSuggestion.suggestion,
      choice: "Declined — kept current plan",
      outcome: "declined",
    };

    updatePlan((prev) => ({
      ...prev,
      activity: [entry, ...prev.activity],
    }));

    setDecisionFeedback("Kept your plan unchanged.");
    setPendingSuggestion(null);
  };

  const handleBackToPlan = () => {
    setActiveTopicId(null);
    setTopicError(null);
    setPendingSuggestion(null);
    setDecisionFeedback(null);
    setClearedRevisionNotice(false);
    setActiveRevisionId(null);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const existingRevisionDate =
    plan && activeTopic
      ? getWaitingRevisionForTopic(plan, activeTopic.id)?.date ?? null
      : null;

  return (
    <div className="flex min-h-screen flex-col bg-[#F2EEE6] text-[#131313]">
      <div className="flex-1">
        {!plan && (
          <SetupScreen
            draft={draft}
            onChangeDraft={setDraft}
            onSubmit={handleMakePlan}
            isLoading={isMakingPlan}
            errorMessage={setupError}
            onDismissError={() => setSetupError(null)}
          />
        )}

        {plan && !activeTopic && (
          <PlanScreen
            plan={plan}
            onStudyTopic={handleStudyTopic}
            onRetakeFromRevision={handleRetakeFromRevision}
            onStartOver={handleStartOver}
          />
        )}

        {plan && activeTopic && (
          <TopicScreen
            subject={plan.subject}
            topic={activeTopic}
            mode={topicMode}
            onChangeMode={setTopicMode}
            onBackToPlan={handleBackToPlan}
            isLoadingContent={isLoadingContent}
            isLoadingRetake={isLoadingRetake}
            loadingText={loadingText}
            errorMessage={topicError}
            onRetryLoadContent={() => void loadTopicContent(plan, activeTopic.id)}
            onRetryRetake={() =>
              void triggerRetakeQuiz(plan, activeTopic.id, activeRevisionId)
            }
            onStartQuiz={handleStartQuiz}
            onStartRetake={handleStartRetake}
            onSubmitQuiz={handleSubmitQuiz}
            pendingSuggestion={pendingSuggestion}
            decisionFeedback={decisionFeedback}
            existingRevisionDate={existingRevisionDate}
            onAcceptSuggestion={handleAcceptSuggestion}
            onDeclineSuggestion={handleDeclineSuggestion}
            clearedRevisionNotice={clearedRevisionNotice}
          />
        )}
      </div>

      <Footer />
    </div>
  );
}
