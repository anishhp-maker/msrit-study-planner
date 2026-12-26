import type { ChecklistTopic, Quiz, QuizResult, StudyTask, Subject } from "@/types";

export interface SubjectReadiness {
  subjectId: string;
  subjectCode: string;
  quizAccuracy: number;
  syllabusCompletion: number;
  taskCompletion: number;
  readiness: number;
}

export interface ReadinessSummary {
  overall: number;
  subjects: SubjectReadiness[];
}

/**
 * Readiness is evidence-based and starts at zero:
 * 60% completed-test accuracy, 30% completed syllabus topics,
 * and 10% completed planner tasks. Subject scores are credit-weighted.
 * Merely opening a quiz does not count; a saved QuizResult is required.
 */
export function calculateReadiness(
  subjects: Subject[],
  quizzes: Quiz[],
  checklist: ChecklistTopic[],
  tasks: StudyTask[],
  results: QuizResult[],
): ReadinessSummary {
  const perSubject = subjects.map((subject): SubjectReadiness => {
    const subjectQuizIds = new Set(
      quizzes.filter((quiz) => quiz.subjectCode === subject.code).map((quiz) => quiz.id),
    );
    const subjectResults = results.filter(
      (result) => subjectQuizIds.has(result.quizId) && result.total > 0,
    );

    const quizAccuracy = subjectResults.length
      ? subjectResults.reduce(
          (sum, result) => sum + Math.max(0, Math.min(1, result.score / result.total)),
          0,
        ) / subjectResults.length
      : 0;

    const subjectTopics = checklist.filter((topic) => topic.subjectId === subject.id);
    const syllabusCompletion = subjectTopics.length
      ? subjectTopics.filter((topic) => topic.completed).length / subjectTopics.length
      : 0;

    const subjectTasks = tasks.filter((task) => task.subjectCode === subject.code);
    const taskCompletion = subjectTasks.length
      ? subjectTasks.filter((task) => task.completed).length / subjectTasks.length
      : 0;

    const readiness = 0.6 * quizAccuracy + 0.3 * syllabusCompletion + 0.1 * taskCompletion;

    return {
      subjectId: subject.id,
      subjectCode: subject.code,
      quizAccuracy,
      syllabusCompletion,
      taskCompletion,
      readiness: Math.round(readiness * 100),
    };
  });

  const totalCredits = subjects.reduce((sum, subject) => sum + subject.credits, 0);
  const overall =
    totalCredits > 0
      ? Math.round(
          perSubject.reduce((sum, item, index) => {
            return sum + item.readiness * subjects[index].credits;
          }, 0) / totalCredits,
        )
      : 0;

  return { overall, subjects: perSubject };
}
