import { jsPDF } from "jspdf";
import type { ClinicalScenarioDocument, DiagnosticTestKey } from "../types/clinicalScenario";

export interface LearnerExportPayload {
  exportedAt: string;
  scenario: { id: string; title: string; version: string };
  progress: {
    currentStageIndex: number;
    currentStageId: string;
    stagesVisitedInOrder: { id: string; title: string }[];
  };
  responses: {
    initialAssessment: {
      vitalSignsWereRequested: boolean;
      facilitatorQuestionAnswer: string;
    };
    historyTaking: {
      topicsAsked: { id: string; label: string }[];
      concernNotes: string;
    };
    physicalExamination: {
      examinationWasRequested: boolean;
      pathophysiologyChoice: string;
      pathophysiologyChoiceLabel: string;
      pathophysiologyNotes: string;
    };
    diagnosticTests: {
      testsRequestedInOrder: DiagnosticTestKey[];
      learnerMemosByTest: Record<string, string>;
      yesNoAnswers: {
        testKey: DiagnosticTestKey;
        testLabel: string;
        questionId: string;
        questionText: string;
        answer: "" | "yes" | "no";
      }[];
    };
    problemIdentification: {
      primaryProblem: string;
      relatedProblems: string;
      differentialDiagnoses: string;
    };
    priorityInterventions: {
      forPrimaryProblem: { id: string; label: string }[];
      forAssociatedProblems: { id: string; label: string }[];
      forDifferentialWorkup: { id: string; label: string }[];
    };
    reassessment: {
      treatmentResponseInterpretation: string;
      treatmentResponseConcerns: string;
      treatmentResponseInterventions: string;
      escalationRedFlagsSelected: { id: string; label: string; rationale: string }[];
    };
    finalFeedback: {
      medicationHoldAndRestart: string;
      consultDiscussion: string;
      selfStrength: string;
      hardestPart: string;
    };
  };
  contextNotes: {
    copdOxygenTeachingBannerWasShown: boolean;
  };
}

type T = (key: string, fallback: string) => string;

function appendMetaLine(root: HTMLElement, label: string, value: string) {
  const row = document.createElement("div");
  row.style.marginBottom = "6px";
  row.style.fontSize = "11px";
  row.style.lineHeight = "1.45";
  const strong = document.createElement("strong");
  strong.textContent = label;
  row.appendChild(strong);
  row.appendChild(document.createTextNode(` ${value}`));
  root.appendChild(row);
}

function appendSectionTitle(root: HTMLElement, title: string) {
  const h = document.createElement("h2");
  h.textContent = title;
  h.style.fontSize = "13px";
  h.style.margin = "18px 0 8px";
  h.style.paddingBottom = "4px";
  h.style.borderBottom = "1px solid #333";
  h.style.fontWeight = "700";
  root.appendChild(h);
}

function appendBlock(root: HTMLElement, heading: string, body: string, t: T) {
  const wrap = document.createElement("div");
  wrap.style.marginBottom = "10px";
  const q = document.createElement("div");
  q.textContent = heading;
  q.style.fontWeight = "600";
  q.style.fontSize = "11px";
  q.style.marginBottom = "4px";
  q.style.lineHeight = "1.35";
  const a = document.createElement("div");
  a.style.whiteSpace = "pre-wrap";
  a.style.wordBreak = "break-word";
  a.style.fontSize = "11px";
  a.style.lineHeight = "1.45";
  a.textContent = body.trim().length ? body : t("pdfEmptyAnswer", "(작성 없음)");
  wrap.append(q, a);
  root.appendChild(wrap);
}

function appendBulletList(root: HTMLElement, heading: string, items: string[], t: T) {
  const wrap = document.createElement("div");
  wrap.style.marginBottom = "10px";
  const q = document.createElement("div");
  q.textContent = heading;
  q.style.fontWeight = "600";
  q.style.fontSize = "11px";
  q.style.marginBottom = "4px";
  wrap.appendChild(q);
  if (!items.length) {
    const empty = document.createElement("div");
    empty.style.fontSize = "11px";
    empty.textContent = t("pdfNoneSelected", "(선택·작성 없음)");
    wrap.appendChild(empty);
  } else {
    const ul = document.createElement("ul");
    ul.style.margin = "0";
    ul.style.paddingLeft = "18px";
    ul.style.fontSize = "11px";
    ul.style.lineHeight = "1.45";
    for (const item of items) {
      const li = document.createElement("li");
      li.textContent = item;
      ul.appendChild(li);
    }
    wrap.appendChild(ul);
  }
  root.appendChild(wrap);
}

function buildExportDom(
  payload: LearnerExportPayload,
  scenario: ClinicalScenarioDocument,
  t: T,
): HTMLElement {
  const root = document.createElement("div");
  root.style.boxSizing = "border-box";
  root.style.padding = "0";
  root.style.background = "#fff";
  root.style.color = "#111";
  root.style.fontFamily =
    "'Malgun Gothic','Apple SD Gothic Neo','Noto Sans KR',sans-serif";

  const mainTitle = document.createElement("h1");
  mainTitle.textContent = t("pdfReportTitle", "학습자 응답 보고서");
  mainTitle.style.fontSize = "16px";
  mainTitle.style.margin = "0 0 12px";
  mainTitle.style.fontWeight = "700";
  root.appendChild(mainTitle);

  appendMetaLine(root, t("pdfFieldScenarioTitle", "시나리오:"), payload.scenario.title);
  appendMetaLine(root, t("pdfFieldScenarioId", "ID:"), payload.scenario.id);
  appendMetaLine(root, t("pdfFieldVersion", "버전:"), payload.scenario.version);
  appendMetaLine(root, t("pdfFieldExportedAt", "저장 시각:"), payload.exportedAt);

  const r = payload.responses;
  const sl = scenario.stageLabels;

  appendSectionTitle(root, `${sl.initial_assessment.title}`);
  appendMetaLine(
    root,
    t("pdfVitalsRequested", "활력확인 요청:"),
    r.initialAssessment.vitalSignsWereRequested ? t("pdfYes", "예") : t("pdfNo", "아니오"),
  );
  appendBlock(root, scenario.initialAssessment.vitalsFacilitatorQuestion, r.initialAssessment.facilitatorQuestionAnswer, t);

  appendSectionTitle(root, `${sl.history_taking.title}`);
  appendBulletList(
    root,
    t("pdfHistoryTopicsAsked", "확인한 병력 주제"),
    r.historyTaking.topicsAsked.map((x) => x.label),
    t,
  );
  appendBlock(root, t("pdfHistoryConcern", "위 병력에서 우려되는 임상 문제"), r.historyTaking.concernNotes, t);

  appendSectionTitle(root, `${sl.physical_examination.title}`);
  appendMetaLine(
    root,
    t("pdfExamRequested", "신체진찰 소견 확인:"),
    r.physicalExamination.examinationWasRequested ? t("pdfYes", "예") : t("pdfNo", "아니오"),
  );
  appendBlock(
    root,
    scenario.physicalExamination.pathophysiologyQuestion,
    [
      r.physicalExamination.pathophysiologyChoiceLabel || t("pdfPathoUnset", "(미선택)"),
      r.physicalExamination.pathophysiologyNotes.trim()
        ? r.physicalExamination.pathophysiologyNotes
        : "",
    ]
      .filter(Boolean)
      .join("\n"),
    t,
  );

  appendSectionTitle(root, `${sl.diagnostic_tests.title}`);
  if (!r.diagnosticTests.testsRequestedInOrder.length) {
    appendBlock(root, t("pdfDiagnostics", "요청한 검사"), t("pdfNoTestsYet", "(아직 검사를 열지 않았습니다)"), t);
  } else {
    for (const key of r.diagnosticTests.testsRequestedInOrder) {
      const test = scenario.diagnosticTests.tests[key];
      const label = test.label;
      const memo = r.diagnosticTests.learnerMemosByTest[key] ?? "";
      appendBlock(root, `${label} (${t("pdfLearnerMemo", "학습자 메모")})`, memo, t);
      const yns = r.diagnosticTests.yesNoAnswers.filter((x) => x.testKey === key);
      if (yns.length) {
        const lines = yns.map((q) => {
          const a =
            q.answer === "yes" ? "YES" : q.answer === "no" ? "NO" : t("pdfYnUnset", "(미표시)");
          return `${q.questionText}\n→ ${a}`;
        });
        appendBlock(root, `${label} (${t("pdfYnQuestions", "해석 선택")})`, lines.join("\n\n"), t);
      }
    }
  }

  const pi = scenario.problemIdentification;
  appendSectionTitle(root, `${sl.problem_identification.title}`);
  appendBlock(root, pi.questionPrimary, r.problemIdentification.primaryProblem, t);
  appendBlock(root, pi.questionRelated, r.problemIdentification.relatedProblems, t);
  appendBlock(root, pi.questionDifferential, r.problemIdentification.differentialDiagnoses, t);

  const intv = scenario.priorityInterventions;
  appendSectionTitle(root, `${sl.priority_interventions.title}`);
  appendBulletList(root, intv.questionPrimary, r.priorityInterventions.forPrimaryProblem.map((x) => x.label), t);
  appendBulletList(root, intv.questionAssociated, r.priorityInterventions.forAssociatedProblems.map((x) => x.label), t);
  appendBulletList(root, intv.questionDifferential, r.priorityInterventions.forDifferentialWorkup.map((x) => x.label), t);

  const rs = scenario.reassessment;
  const tr = rs.treatmentResponse;
  appendSectionTitle(root, `${sl.reassessment.title}`);
  appendBlock(root, tr.questionInterpret, r.reassessment.treatmentResponseInterpretation, t);
  appendBlock(root, tr.questionConcern, r.reassessment.treatmentResponseConcerns, t);
  appendBlock(root, tr.questionInterventions, r.reassessment.treatmentResponseInterventions, t);
  const flagIntro = rs.escalationRedFlags.instructions;
  if (r.reassessment.escalationRedFlagsSelected.length) {
    const body = r.reassessment.escalationRedFlagsSelected
      .map((f) => {
        const note = f.rationale.trim();
        return note ? `• ${f.label}\n  ${note}` : `• ${f.label}`;
      })
      .join("\n\n");
    appendBlock(root, `${rs.escalationRedFlags.sectionTitle}\n${flagIntro}`, body, t);
  } else {
    appendBlock(root, `${rs.escalationRedFlags.sectionTitle}\n${flagIntro}`, t("pdfNoFlags", "(선택한 위험 신호 없음)"), t);
  }

  const ff = scenario.finalFeedback;
  appendSectionTitle(root, `${sl.final_feedback.title}`);
  appendBlock(root, ff.questionMedicationHoldRestart, r.finalFeedback.medicationHoldAndRestart, t);
  appendBlock(root, ff.questionConsultDiscussion, r.finalFeedback.consultDiscussion, t);
  appendBlock(root, ff.questionSelfStrength, r.finalFeedback.selfStrength, t);
  appendBlock(root, ff.questionHardestPart, r.finalFeedback.hardestPart, t);

  appendSectionTitle(root, t("pdfSectionMeta", "기타"));
  appendMetaLine(
    root,
    t("pdfCopdBannerShown", "COPD/산소 교육 배너 표시됨:"),
    payload.contextNotes.copdOxygenTeachingBannerWasShown ? t("pdfYes", "예") : t("pdfNo", "아니오"),
  );
  const visited = payload.progress.stagesVisitedInOrder.map((s) => s.title).join(" → ");
  appendMetaLine(root, t("pdfStagesVisited", "진행한 단계:"), visited || "(—)");

  return root;
}

export async function exportLearnerResponsesPdf(
  payload: LearnerExportPayload,
  scenario: ClinicalScenarioDocument,
  t: T,
): Promise<void> {
  const container = buildExportDom(payload, scenario, t);
  container.style.position = "fixed";
  container.style.left = "-12000px";
  container.style.top = "0";
  container.style.width = "780px";

  document.body.appendChild(container);

  const stamp = new Date().toISOString().slice(0, 19).replace(/:/g, "-");
  const safeId = scenario.meta.id.replace(/[^a-zA-Z0-9-_]/g, "_");
  const filename = `learner-responses_${safeId}_${stamp}.pdf`;

  const pdf = new jsPDF({ unit: "pt", format: "a4", orientation: "portrait", compress: true });

  try {
    await pdf.html(container, {
      x: 28,
      y: 28,
      width: 539,
      windowWidth: 780,
      autoPaging: "text",
      html2canvas: {
        scale: 0.72,
        useCORS: true,
        letterRendering: true,
      },
    });
    pdf.save(filename);
  } finally {
    document.body.removeChild(container);
  }
}
