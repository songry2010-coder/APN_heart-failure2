/** Mirrors `public/clinical-scenario.json` — keep in sync when editing the JSON file */

export type StageId =
  | "initial_assessment"
  | "history_taking"
  | "physical_examination"
  | "diagnostic_tests"
  | "problem_identification"
  | "priority_interventions"
  | "reassessment"
  | "final_feedback";

export interface ScenarioMeta {
  id: string;
  title: string;
  subtitle: string;
  version: string;
  localeNote: string;
  hiddenDiagnosis: string;
  hiddenDiagnosisKo: string;
}

/** Optional YES/NO prompts after image (e.g. ECG interpretation). */
export interface DiagnosticYesNoQuestion {
  id: string;
  text: string;
}

/** Text lines shown after optional illustration (may be empty). */
export interface DiagnosticLineTest {
  label: string;
  lines: string[];
  /**
   * File path relative to `public/` (no leading slash), e.g. `img/ecg.png`.
   * Dev & production: served as `{base}img/ecg.png`.
   */
  imageSrc?: string;
  imageAlt?: string;
  imageCaption?: string;
  yesNoQuestions?: DiagnosticYesNoQuestion[];
  /** Overrides default learner memo title/prompt for this test (e.g. CXR observation). */
  learnerMemoPrompt?: string;
  learnerMemoHint?: string;
  learnerMemoPlaceholder?: string;
}

export interface PatientBlock {
  age: number;
  sex: string;
  pastHistory: string[];
  chiefComplaint: string;
  mentalStatus: string;
}

export type InterventionChecklistItem = {
  id: string;
  label: string;
  /** Selecting this item in any checklist shows the oxygen/COPD teaching banner. */
  triggersOxygenTeachingMoment?: boolean;
};

export interface ReassessmentTreatmentResponseBlock {
  sectionTitle: string;
  intro?: string;
  dataLines: string[];
  questionInterpret: string;
  questionConcern: string;
  questionInterventions: string;
}

export interface ReassessmentEscalationItem {
  id: string;
  label: string;
}

export interface ReassessmentEscalationBlock {
  sectionTitle: string;
  instructions: string;
  items: ReassessmentEscalationItem[];
}

export interface ClinicalScenarioDocument {
  meta: ScenarioMeta;
  stageOrder: StageId[];
  stageLabels: Record<StageId, { title: string; summary: string }>;
  patient: PatientBlock;
  initialAssessment: {
    patientNarrative: string;
    facilitatorOpening: string;
    vitals: Record<string, string>;
    vitalsFacilitatorQuestion: string;
    vitalsTeachingPoints: string[];
  };
  historyTaking: {
    facilitatorPrompt: string;
    topics: { id: string; label: string; response: string }[];
  };
  physicalExamination: {
    facilitatorPrompt: string;
    pathophysiologyQuestion: string;
    findings: string[];
    expectedReasoningCue: string;
  };
  /** Text bullet tests; optional image under `public/` (see `imageSrc`). */
  diagnosticTests: {
    facilitatorPrompt: string;
    tests: {
      ekg: DiagnosticLineTest;
      cxr: DiagnosticLineTest;
      lungus: DiagnosticLineTest;
      echo: DiagnosticLineTest;
      abga: {
        label: string;
        values: { name: string; value: string }[];
        hint: string;
      };
      labs: { label: string; rows: [string, string][]; hint: string };
    };
    interpretationBullets: string[];
  };
  problemIdentification: {
    facilitatorPrompt: string;
    /** Learner-facing prompts (faculty answers remain below toggle). */
    questionPrimary: string;
    questionRelated: string;
    questionDifferential: string;
    primaryProblem: string;
    associatedProblems: string[];
    differentialHighlights: string[];
  };
  priorityInterventions: {
    facilitatorPrompt: string;
    questionPrimary: string;
    questionAssociated: string;
    questionDifferential: string;
    /** Same items repeated under each question; includes distractors (e.g. inappropriate oxygen). */
    checklistItems: InterventionChecklistItem[];
    oxygenTeachingMoment: {
      triggerLabel: string;
      bannerTitle: string;
      bannerText: string;
    };
    categoryHints: string[];
  };
  reassessment: {
    facilitatorPrompt: string;
    treatmentResponse: ReassessmentTreatmentResponseBlock;
    escalationRedFlags: ReassessmentEscalationBlock;
    /** Optional collapsed faculty bullets (monitoring / triggers / reflection). */
    facultyReference?: {
      afterDiuresisMonitor: string[];
      escalationTriggers: string[];
      reflectiveQuestions: string[];
    };
  };
  finalFeedback: {
    /** Optional opening line (e.g. facilitator framing). */
    intro?: string;
    caseDiagnosisLine: string;
    postSimulationInstruction: string;
    questionMedicationHoldRestart: string;
    questionConsultDiscussion: string;
    questionSelfStrength: string;
    questionHardestPart: string;
    referencesNote: string;
    /** Collapsible facilitator prompts — not required for learner flow. */
    facultyDebrief?: {
      strengthsPrompt: string;
      gapsPrompt: string;
      unsafeChoicesPrompt: string;
      recommendedSequence: string[];
    };
  };
  uiStrings: Record<string, string>;
}

export type DiagnosticTestKey = keyof ClinicalScenarioDocument["diagnosticTests"]["tests"];
