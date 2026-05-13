import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import type {
  ClinicalScenarioDocument,
  DiagnosticLineTest,
  DiagnosticTestKey,
  StageId,
} from "../types/clinicalScenario";

const DIAGNOSTIC_ORDER: DiagnosticTestKey[] = [
  "ekg",
  "cxr",
  "lungus",
  "echo",
  "abga",
  "labs",
];

function emptyDiagnosticMemos(): Record<DiagnosticTestKey, string> {
  return {
    ekg: "",
    cxr: "",
    lungus: "",
    echo: "",
    abga: "",
    labs: "",
  };
}

/** Resolve path under `public/` for <img src>. Encodes each segment (spaces, non-ASCII). */
function diagYesNoKey(testKey: DiagnosticTestKey, questionId: string): string {
  return `${testKey}:${questionId}`;
}

function publicImageUrl(relativePath: string): string {
  const rel = relativePath.trim().replace(/^\/+/, "");
  const encodedPath = rel
    .split("/")
    .filter(Boolean)
    .map((seg) => encodeURIComponent(seg))
    .join("/");
  const base = import.meta.env.BASE_URL;
  return base.endsWith("/") ? `${base}${encodedPath}` : `${base}/${encodedPath}`;
}

function RowTable({ rows }: { rows: [string, string][] }) {
  return (
    <table className="sim-table">
      <tbody>
        {rows.map(([label, val]) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            <td>{val}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Panel({
  title,
  children,
  footer,
}: {
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <section className="stage-panel">
      <h2 className="stage-panel__title">{title}</h2>
      <div className="stage-panel__body">{children}</div>
      {footer ? <div className="stage-panel__footer">{footer}</div> : null}
    </section>
  );
}

export default function ClinicalReasoningSimulator({
  scenarioDocument: doc,
}: {
  scenarioDocument: ClinicalScenarioDocument;
}) {
  const [stageIdx, setStageIdx] = useState(0);

  const [vitalsShown, setVitalsShown] = useState(false);
  const [vitalsFacilitatorAnswer, setVitalsFacilitatorAnswer] = useState("");
  const [historyAsked, setHistoryAsked] = useState(() => new Set<string>());
  const [historyConcernNotes, setHistoryConcernNotes] = useState("");
  const [examShown, setExamShown] = useState(false);
  /** "1" = pulmonary congestion only — required to advance past physical examination */
  const [pathophysiologyChoice, setPathophysiologyChoice] = useState<"" | "1" | "2" | "3">("");
  const [pathophysiologyNotes, setPathophysiologyNotes] = useState("");
  const [testsShown, setTestsShown] = useState(() => new Set<DiagnosticTestKey>());
  const [diagnosticMemos, setDiagnosticMemos] = useState(emptyDiagnosticMemos);
  const [diagnosticYesNo, setDiagnosticYesNo] = useState<
    Record<string, "yes" | "no" | "">
  >({});
  const [showProblemReference, setShowProblemReference] = useState(false);
  const [problemPrimaryAnswer, setProblemPrimaryAnswer] = useState("");
  const [problemRelatedAnswer, setProblemRelatedAnswer] = useState("");
  const [problemDifferentialAnswer, setProblemDifferentialAnswer] = useState("");
  const [showInterventionReference, setShowInterventionReference] = useState(false);
  const [copdBanner, setCopdBanner] = useState(false);
  const [interventionPrimaryIds, setInterventionPrimaryIds] = useState(() => new Set<string>());
  const [interventionAssociatedIds, setInterventionAssociatedIds] = useState(
    () => new Set<string>(),
  );
  const [interventionDifferentialIds, setInterventionDifferentialIds] = useState(
    () => new Set<string>(),
  );
  const [reassessmentInterpret, setReassessmentInterpret] = useState("");
  const [reassessmentConcern, setReassessmentConcern] = useState("");
  const [reassessmentInterventions, setReassessmentInterventions] = useState("");
  const [reassessmentRedFlagIds, setReassessmentRedFlagIds] = useState(
    () => new Set<string>(),
  );
  const [reassessmentRedFlagNotes, setReassessmentRedFlagNotes] = useState<
    Record<string, string>
  >({});
  const [showReassessmentFaculty, setShowReassessmentFaculty] = useState(false);
  const [finalFeedbackMed, setFinalFeedbackMed] = useState("");
  const [finalFeedbackConsult, setFinalFeedbackConsult] = useState("");
  const [finalFeedbackStrength, setFinalFeedbackStrength] = useState("");
  const [finalFeedbackHardest, setFinalFeedbackHardest] = useState("");
  const [showFinalFacultyDebrief, setShowFinalFacultyDebrief] = useState(false);
  /** After clicking continue on the last stage, show completion and freeze forward progress. */
  const [simulationComplete, setSimulationComplete] = useState(false);
  const [pdfExportBusy, setPdfExportBusy] = useState(false);

  const ui = doc.uiStrings;
  const g = (key: string, fallback: string) => ui[key] ?? fallback;

  const downloadLearnerResponses = useCallback(() => {
    const checklistById = Object.fromEntries(
      doc.priorityInterventions.checklistItems.map((i) => [i.id, i.label]),
    );
    const interventionResolved = (ids: Set<string>) =>
      [...ids]
        .sort()
        .map((id) => ({ id, label: checklistById[id] ?? id }));

    const diagnosticYesNoHuman: {
      testKey: DiagnosticTestKey;
      testLabel: string;
      questionId: string;
      questionText: string;
      answer: "" | "yes" | "no";
    }[] = [];

    for (const key of DIAGNOSTIC_ORDER) {
      const raw = doc.diagnosticTests.tests[key];
      if (!("lines" in raw)) continue;
      const lt = raw as DiagnosticLineTest;
      if (!lt.yesNoQuestions?.length) continue;
      for (const q of lt.yesNoQuestions) {
        const ynk = diagYesNoKey(key, q.id);
        diagnosticYesNoHuman.push({
          testKey: key,
          testLabel: lt.label,
          questionId: q.id,
          questionText: q.text,
          answer: diagnosticYesNo[ynk] ?? "",
        });
      }
    }

    const pathophysiologyChoiceLabel =
      pathophysiologyChoice === "1"
        ? ui.examPathoOpt1 ?? "(1) Pulmonary congestion"
        : pathophysiologyChoice === "2"
          ? ui.examPathoOpt2 ?? "(2) Infection"
          : pathophysiologyChoice === "3"
            ? ui.examPathoOpt3 ?? "(3) COPD overlap"
            : "";

    const testsRequestedInOrder = DIAGNOSTIC_ORDER.filter((k) => testsShown.has(k));

    const escalationItems = doc.reassessment.escalationRedFlags.items;
    const redFlagExport = escalationItems
      .filter((item) => reassessmentRedFlagIds.has(item.id))
      .map((item) => ({
        id: item.id,
        label: item.label,
        rationale: reassessmentRedFlagNotes[item.id] ?? "",
      }));

    const payload = {
      exportedAt: new Date().toISOString(),
      scenario: {
        id: doc.meta.id,
        title: doc.meta.title,
        version: doc.meta.version,
      },
      progress: {
        currentStageIndex: stageIdx,
        currentStageId: doc.stageOrder[stageIdx],
        stagesVisitedInOrder: doc.stageOrder
          .slice(0, stageIdx + 1)
          .map((sid) => ({ id: sid, title: doc.stageLabels[sid].title })),
      },
      responses: {
        initialAssessment: {
          vitalSignsWereRequested: vitalsShown,
          facilitatorQuestionAnswer: vitalsFacilitatorAnswer,
        },
        historyTaking: {
          topicsAsked: doc.historyTaking.topics
            .filter((t) => historyAsked.has(t.id))
            .map((t) => ({ id: t.id, label: t.label })),
          concernNotes: historyConcernNotes,
        },
        physicalExamination: {
          examinationWasRequested: examShown,
          pathophysiologyChoice,
          pathophysiologyChoiceLabel,
          pathophysiologyNotes,
        },
        diagnosticTests: {
          testsRequestedInOrder,
          learnerMemosByTest: { ...diagnosticMemos },
          yesNoAnswers: diagnosticYesNoHuman,
        },
        problemIdentification: {
          primaryProblem: problemPrimaryAnswer,
          relatedProblems: problemRelatedAnswer,
          differentialDiagnoses: problemDifferentialAnswer,
        },
        priorityInterventions: {
          forPrimaryProblem: interventionResolved(interventionPrimaryIds),
          forAssociatedProblems: interventionResolved(interventionAssociatedIds),
          forDifferentialWorkup: interventionResolved(interventionDifferentialIds),
        },
        reassessment: {
          treatmentResponseInterpretation: reassessmentInterpret,
          treatmentResponseConcerns: reassessmentConcern,
          treatmentResponseInterventions: reassessmentInterventions,
          escalationRedFlagsSelected: redFlagExport,
        },
        finalFeedback: {
          medicationHoldAndRestart: finalFeedbackMed,
          consultDiscussion: finalFeedbackConsult,
          selfStrength: finalFeedbackStrength,
          hardestPart: finalFeedbackHardest,
        },
      },
      contextNotes: {
        copdOxygenTeachingBannerWasShown: copdBanner,
      },
    };

    setPdfExportBusy(true);
    import("../utils/exportLearnerPdf")
      .then(({ exportLearnerResponsesPdf }) => exportLearnerResponsesPdf(payload, doc, g))
      .catch((err) => {
        console.error(err);
        window.alert(
          g(
            "exportPdfError",
            "PDF를 만들지 못했습니다. 잠시 후 다시 시도하거나 다른 브라우저에서 실행해 보세요.",
          ),
        );
      })
      .finally(() => setPdfExportBusy(false));
  }, [
    stageIdx,
    vitalsShown,
    vitalsFacilitatorAnswer,
    historyAsked,
    historyConcernNotes,
    examShown,
    pathophysiologyChoice,
    pathophysiologyNotes,
    testsShown,
    diagnosticMemos,
    diagnosticYesNo,
    problemPrimaryAnswer,
    problemRelatedAnswer,
    problemDifferentialAnswer,
    interventionPrimaryIds,
    interventionAssociatedIds,
    interventionDifferentialIds,
    reassessmentInterpret,
    reassessmentConcern,
    reassessmentInterventions,
    reassessmentRedFlagIds,
    reassessmentRedFlagNotes,
    finalFeedbackMed,
    finalFeedbackConsult,
    finalFeedbackStrength,
    finalFeedbackHardest,
    copdBanner,
    ui.examPathoOpt1,
    ui.examPathoOpt2,
    ui.examPathoOpt3,
    g,
    doc,
  ]);

  const goNext = useCallback(() => {
    setStageIdx((i) => Math.min(i + 1, doc.stageOrder.length - 1));
  }, [doc]);

  const goPrev = useCallback(() => {
    setStageIdx((i) => Math.max(i - 1, 0));
  }, []);

  const jumpStage = useCallback((idx: number) => {
    if (idx >= 0 && idx < doc.stageOrder.length) setStageIdx(idx);
  }, [doc]);

  const toggleInterventionBucket = useCallback(
    (setter: Dispatch<SetStateAction<Set<string>>>, id: string) => {
      setter((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
    },
    [],
  );

  const toggleReassessmentRedFlag = useCallback((id: string) => {
    setReassessmentRedFlagIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const setReassessmentRedFlagNote = useCallback((id: string, value: string) => {
    setReassessmentRedFlagNotes((prev) => ({ ...prev, [id]: value }));
  }, []);

  const oxygenTeachingTriggerIds = useMemo(
    () =>
      doc.priorityInterventions.checklistItems
        .filter((i) => i.triggersOxygenTeachingMoment)
        .map((i) => i.id),
    [doc],
  );

  useEffect(() => {
    const hit = oxygenTeachingTriggerIds.some(
      (id) =>
        interventionPrimaryIds.has(id) ||
        interventionAssociatedIds.has(id) ||
        interventionDifferentialIds.has(id),
    );
    if (hit) setCopdBanner(true);
  }, [
    interventionPrimaryIds,
    interventionAssociatedIds,
    interventionDifferentialIds,
    oxygenTeachingTriggerIds,
  ]);

  useEffect(() => {
    if (stageIdx < doc.stageOrder.length && doc.stageOrder[stageIdx] !== "final_feedback") {
      setSimulationComplete(false);
    }
  }, [stageIdx, doc.stageOrder]);

  const patientSummary = useMemo(() => {
    const p = doc.patient;
    return `${p.age} y · ${p.sex} · ${p.chiefComplaint} · ${p.mentalStatus}`;
  }, [doc]);

  const stageLabels = doc.stageLabels;
  const stageId = doc.stageOrder[stageIdx] as StageId;

  const physicalExamBlocksContinue =
    stageId === "physical_examination" &&
    (!examShown || pathophysiologyChoice !== "1");

  const renderStageContent = () => {
    const sid = stageId;
    const cp = g("continuePrompt", "다음으로 무엇을 확인하거나 시행하시겠습니까?");

    switch (sid) {
      case "initial_assessment":
        return (
          <Panel
            title={stageLabels.initial_assessment.title}
            footer={<p className="sim-note subtle">{cp}</p>}
          >
            <p>{doc.initialAssessment.patientNarrative}</p>
            <p className="fac-inline">
              <strong>Facilitator:</strong> {doc.initialAssessment.facilitatorOpening}
            </p>
            <button
              type="button"
              className={`sim-btn ${vitalsShown ? "is-done" : ""}`}
              disabled={vitalsShown}
              onClick={() => setVitalsShown(true)}
            >
              {g("requestVitals", "Request vital signs")}
            </button>
            {vitalsShown ? (
              <div className="sim-card stage-card">
                <h3 className="sim-card__title">{g("vitalsTitle", "Vital signs")}</h3>
                <RowTable rows={Object.entries(doc.initialAssessment.vitals)} />
                <p className="sim-note">
                  <strong>Facilitator:</strong> {doc.initialAssessment.vitalsFacilitatorQuestion}
                </p>
                <div className="learner-response-block">
                  <label htmlFor="vitals-facilitator-answer" className="learner-field-label">
                    {g("vitalsAnswerLabel", "학습자 답변")}
                  </label>
                  <p className="learner-field-hint muted">
                    {g(
                      "vitalsAnswerHint",
                      "위 질문에 대해 생각을 정리해 적어 보세요. (채점 없음 · 서버로 전송되지 않음)",
                    )}
                  </p>
                  <textarea
                    id="vitals-facilitator-answer"
                    className="learner-textarea"
                    rows={5}
                    value={vitalsFacilitatorAnswer}
                    onChange={(e) => setVitalsFacilitatorAnswer(e.target.value)}
                    placeholder={g(
                      "vitalsAnswerPlaceholder",
                      "이 활력징후에서 우선적으로 주목할 문제를 작성해 보세요.",
                    )}
                  />
                </div>
                <details className="details-block">
                  <summary>Faculty teaching points</summary>
                  <ul className="sim-list">
                    {doc.initialAssessment.vitalsTeachingPoints.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </details>
              </div>
            ) : null}
          </Panel>
        );

      case "history_taking":
        return (
          <Panel
            title={stageLabels.history_taking.title}
            footer={<p className="sim-note subtle">{cp}</p>}
          >
            <p>{doc.historyTaking.facilitatorPrompt}</p>
            <div className="btn-grid">
              {doc.historyTaking.topics.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`sim-btn ${historyAsked.has(t.id) ? "is-done" : ""}`}
                  disabled={historyAsked.has(t.id)}
                  onClick={() =>
                    setHistoryAsked((prev) => new Set(prev).add(t.id))
                  }
                >
                  {t.label}
                </button>
              ))}
            </div>
            {doc.historyTaking.topics
              .filter((t) => historyAsked.has(t.id))
              .map((t) => (
                <article key={t.id} className="sim-card stage-card">
                  <h3 className="sim-card__title">
                    {g("patientResponseHeading", "Patient response")} — {t.label}
                  </h3>
                  <p className="sim-quote">“{t.response}”</p>
                </article>
              ))}
            <div className="learner-response-block history-concern-block">
              <label htmlFor="history-concern-notes" className="learner-field-label">
                {g(
                  "historyConcernLabel",
                  "위 병력에서 우려되는 임상 문제",
                )}
              </label>
              <p className="learner-field-hint muted">
                {g(
                  "historyConcernHint",
                  "지금까지 확인한 병력을 바탕으로 우려되는 소견·감별·안전 이슈를 정리해 보세요. (채점 없음 · 서버 미전송)",
                )}
              </p>
              <textarea
                id="history-concern-notes"
                className="learner-textarea learner-textarea--compact"
                rows={5}
                value={historyConcernNotes}
                onChange={(e) => setHistoryConcernNotes(e.target.value)}
                placeholder={g(
                  "historyConcernPlaceholder",
                  "예: HF 악화·폐울혈 가능성, 감염/폐렴 낙인, COPD 악화, 항응고·부정맥 등",
                )}
              />
            </div>
          </Panel>
        );

      case "physical_examination":
        return (
          <Panel
            title={stageLabels.physical_examination.title}
            footer={<p className="sim-note subtle">{cp}</p>}
          >
            <p>{doc.physicalExamination.facilitatorPrompt}</p>
            <button
              type="button"
              className={`sim-btn ${examShown ? "is-done" : ""}`}
              disabled={examShown}
              onClick={() => setExamShown(true)}
            >
              {g("requestExam", "Reveal examination findings")}
            </button>
            {examShown ? (
              <div className="sim-card stage-card">
                <h3 className="sim-card__title">{g("examTitle", "Physical examination findings")}</h3>
                <ul className="sim-list">
                  {doc.physicalExamination.findings.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
                <p className="sim-note">
                  <strong>Facilitator:</strong> {doc.physicalExamination.pathophysiologyQuestion}
                </p>
                <fieldset className="patho-fieldset">
                  <legend className="learner-field-label">
                    {g("examPathoAnswerLabel", "학습자 선택")}
                  </legend>
                  <div className="radio-stack">
                    {(
                      [
                        ["1", "examPathoOpt1", "(1) Pulmonary congestion"],
                        ["2", "examPathoOpt2", "(2) Infection"],
                        ["3", "examPathoOpt3", "(3) COPD overlap"],
                      ] as const
                    ).map(([value, key, fb]) => (
                      <label key={value} className="radio-row">
                        <input
                          type="radio"
                          name="pathophysiology-choice"
                          value={value}
                          checked={pathophysiologyChoice === value}
                          onChange={() => setPathophysiologyChoice(value)}
                        />
                        <span>{g(key, fb)}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <label htmlFor="pathophysiology-notes" className="learner-field-label secondary">
                  {g("examPathoNotesLabel", "근거·추가 서술 (선택)")}
                </label>
                <textarea
                  id="pathophysiology-notes"
                  className="learner-textarea learner-textarea--compact"
                  rows={3}
                  value={pathophysiologyNotes}
                  onChange={(e) => setPathophysiologyNotes(e.target.value)}
                  placeholder={g(
                    "examPathoNotesPlaceholder",
                    "선택과 연결되는 근거를 적어 보세요. (선택)",
                  )}
                />
                {pathophysiologyChoice === "2" || pathophysiologyChoice === "3" ? (
                  <p className="sim-note patho-feedback" role="status">
                    {g("examPathoWrongFeedback", "")}
                  </p>
                ) : null}
                <details className="details-block">
                  <summary>{g("examFacultyReasoningSummary", "교수 참고")}</summary>
                  <p className="sim-hint">{doc.physicalExamination.expectedReasoningCue}</p>
                </details>
              </div>
            ) : null}
          </Panel>
        );

      case "diagnostic_tests": {
        const nextDiagnosticKey =
          DIAGNOSTIC_ORDER.find((k) => !testsShown.has(k)) ?? null;
        return (
          <Panel
            title={stageLabels.diagnostic_tests.title}
            footer={<p className="sim-note subtle">{cp}</p>}
          >
            <p>{doc.diagnosticTests.facilitatorPrompt}</p>
            <p className="sim-hint diag-flow-hint">
              {g(
                "diagSequentialHint",
                "검사는 순서대로 열립니다. 카드와 메모를 작성한 뒤 아래 버튼으로 다음 검사를 요청하세요.",
              )}
            </p>
            {DIAGNOSTIC_ORDER.filter((k) => testsShown.has(k)).map((key) => {
              const t = doc.diagnosticTests.tests[key];
              const memoId = `diagnostic-memo-${key}`;
              const lt = "lines" in t ? (t as DiagnosticLineTest) : null;
              const memoLabel =
                lt?.learnerMemoPrompt?.trim() ||
                g("diagnosticMemoLabel", "학습자 메모 (정상·문제점)");
              const memoHintExplicit = lt?.learnerMemoHint;
              const memoHintDefault = g(
                "diagnosticMemoHint",
                "정상 여부와 임상적 문제점·감별 포인트를 적어 보세요.",
              );
              const memoHint =
                memoHintExplicit !== undefined ? memoHintExplicit : memoHintDefault;
              const memoPlaceholder =
                lt?.learnerMemoPlaceholder?.trim() ||
                g(
                  "diagnosticMemoPlaceholder",
                  "이 검사 결과에 대한 나의 해석을 적습니다.",
                );
              return (
                <article key={key} className="sim-card stage-card">
                  <h3 className="sim-card__title">{t.label}</h3>
                  {"lines" in t ? (
                    <>
                      {lt?.imageSrc?.trim() ? (
                        <figure className="diag-figure">
                          <img
                            className="diag-img"
                            src={publicImageUrl(lt.imageSrc)}
                            alt={lt.imageAlt ?? ""}
                            loading="lazy"
                          />
                          {lt.imageCaption?.trim() ? (
                            <figcaption className="diag-caption">
                              {lt.imageCaption}
                            </figcaption>
                          ) : null}
                        </figure>
                      ) : null}
                      {lt?.yesNoQuestions?.length ? (
                        <div className="diag-yesno-block">
                          {lt.yesNoQuestions.map((q) => {
                            const ynk = diagYesNoKey(key, q.id);
                            return (
                              <fieldset key={q.id} className="diag-yesno-fieldset">
                                <legend className="diag-yesno-legend">{q.text}</legend>
                                <div className="diag-yesno-row" role="radiogroup">
                                  {(["yes", "no"] as const).map((val) => (
                                    <label key={val} className="diag-yesno-option">
                                      <input
                                        type="radio"
                                        name={ynk}
                                        value={val}
                                        checked={diagnosticYesNo[ynk] === val}
                                        onChange={() =>
                                          setDiagnosticYesNo((prev) => ({
                                            ...prev,
                                            [ynk]: val,
                                          }))
                                        }
                                      />
                                      <span>{val === "yes" ? "YES" : "NO"}</span>
                                    </label>
                                  ))}
                                </div>
                              </fieldset>
                            );
                          })}
                        </div>
                      ) : null}
                      {lt && lt.lines.length > 0 ? (
                        <ul className="sim-list">
                          {lt.lines.map((line) => (
                            <li key={line}>{line}</li>
                          ))}
                        </ul>
                      ) : null}
                    </>
                  ) : key === "abga" ? (
                    <>
                      <RowTable
                        rows={t.values.map((v) => [v.name, v.value] as [string, string])}
                      />
                      <p className="sim-hint">{t.hint}</p>
                    </>
                  ) : (
                    <>
                      <RowTable rows={t.rows} />
                      <p className="sim-hint">{t.hint}</p>
                    </>
                  )}
                  <div className="learner-response-block diagnostic-memo-block">
                    <label htmlFor={memoId} className="learner-field-label secondary">
                      {memoLabel}
                    </label>
                    {memoHint.trim() ? (
                      <p className="learner-field-hint muted">{memoHint}</p>
                    ) : null}
                    <textarea
                      id={memoId}
                      className="learner-textarea learner-textarea--compact"
                      rows={4}
                      value={diagnosticMemos[key]}
                      onChange={(e) =>
                        setDiagnosticMemos((prev) => ({
                          ...prev,
                          [key]: e.target.value,
                        }))
                      }
                      placeholder={memoPlaceholder}
                    />
                  </div>
                </article>
              );
            })}
            <div className="diag-next-action">
              <p className="section-label">{g("diagNextRequestLabel", "다음 검사 요청")}</p>
              {nextDiagnosticKey ? (
                <button
                  type="button"
                  className="sim-btn primary diag-next-btn"
                  onClick={() =>
                    setTestsShown((prev) => new Set(prev).add(nextDiagnosticKey))
                  }
                >
                  {g("diagNextRequestButton", "결과 확인 후 다음 검사 열기")}:{" "}
                  <strong>{doc.diagnosticTests.tests[nextDiagnosticKey].label}</strong>
                </button>
              ) : (
                <p className="sim-note diag-all-done">
                  {g(
                    "diagAllRequested",
                    "요청 가능한 검사를 모두 확인했습니다.",
                  )}
                </p>
              )}
            </div>
            {testsShown.size > 0 ? (
              <details className="details-block">
                <summary>Interpretation cues (faculty)</summary>
                <ul className="sim-list">
                  {doc.diagnosticTests.interpretationBullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </details>
            ) : null}
          </Panel>
        );
      }

      case "problem_identification": {
        const pi = doc.problemIdentification;
        return (
          <Panel
            title={stageLabels.problem_identification.title}
            footer={<p className="sim-note subtle">{cp}</p>}
          >
            <p className="fac-inline">{pi.facilitatorPrompt}</p>

            <div className="learner-response-block problem-id-block">
              <label htmlFor="problem-primary" className="learner-field-label">
                {pi.questionPrimary}
              </label>
              <textarea
                id="problem-primary"
                className="learner-textarea learner-textarea--compact"
                rows={4}
                value={problemPrimaryAnswer}
                onChange={(e) => setProblemPrimaryAnswer(e.target.value)}
                placeholder={g(
                  "problemIdPrimaryPlaceholder",
                  "주 건강문제를 작성합니다.",
                )}
              />
            </div>

            <div className="learner-response-block problem-id-block">
              <label htmlFor="problem-related" className="learner-field-label">
                {pi.questionRelated}
              </label>
              <textarea
                id="problem-related"
                className="learner-textarea learner-textarea--compact"
                rows={4}
                value={problemRelatedAnswer}
                onChange={(e) => setProblemRelatedAnswer(e.target.value)}
                placeholder={g(
                  "problemIdRelatedPlaceholder",
                  "관련 건강문제를 작성합니다.",
                )}
              />
            </div>

            <div className="learner-response-block problem-id-block">
              <label htmlFor="problem-differential" className="learner-field-label">
                {pi.questionDifferential}
              </label>
              <textarea
                id="problem-differential"
                className="learner-textarea learner-textarea--compact"
                rows={5}
                value={problemDifferentialAnswer}
                onChange={(e) => setProblemDifferentialAnswer(e.target.value)}
                placeholder={g(
                  "problemIdDifferentialPlaceholder",
                  "감별진단 3개 이상을 작성합니다.",
                )}
              />
            </div>

            <div className="problem-faculty-footer">
              <p className="sim-hint problem-faculty-hint">
                {g(
                  "problemIdFacultyFooterHint",
                  "작성 후 필요 시 아래에서 교수 참고 목록을 열 수 있습니다.",
                )}
              </p>
              <p className="section-label problem-faculty-section-label">
                {g("problemIdFacultySectionTitle", "교수 참고 (선택)")}
              </p>
              <button
                type="button"
                className="sim-btn"
                onClick={() => setShowProblemReference((v) => !v)}
              >
                {showProblemReference
                  ? g("hideFacultyReference", "Hide faculty reference")
                  : g("showFacultyReference", "Show faculty reference list")}
              </button>
              {showProblemReference ? (
                <div className="sim-card stage-card reference-card problem-faculty-card">
                  <p>
                    <strong>Primary problem:</strong> {pi.primaryProblem}
                  </p>
                  <p>
                    <strong>Associated problems:</strong>
                  </p>
                  <ul className="sim-list">
                    {pi.associatedProblems.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                  <p>
                    <strong>Differential highlights:</strong>
                  </p>
                  <ul className="sim-list">
                    {pi.differentialHighlights.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </Panel>
        );
      }

      case "priority_interventions": {
        const pi = doc.priorityInterventions;
        const checklistBlocks: {
          sectionKey: string;
          legend: string;
          checked: Set<string>;
          setChecked: Dispatch<SetStateAction<Set<string>>>;
        }[] = [
          {
            sectionKey: "primary",
            legend: pi.questionPrimary,
            checked: interventionPrimaryIds,
            setChecked: setInterventionPrimaryIds,
          },
          {
            sectionKey: "associated",
            legend: pi.questionAssociated,
            checked: interventionAssociatedIds,
            setChecked: setInterventionAssociatedIds,
          },
          {
            sectionKey: "differential",
            legend: pi.questionDifferential,
            checked: interventionDifferentialIds,
            setChecked: setInterventionDifferentialIds,
          },
        ];

        return (
          <Panel
            title={stageLabels.priority_interventions.title}
            footer={<p className="sim-note subtle">{cp}</p>}
          >
            <p className="fac-inline">{pi.facilitatorPrompt}</p>
            <p className="sim-hint">
              {g(
                "priorityInterventionsHint",
                "The same list appears three times; check items under each question.",
              )}
            </p>

            {checklistBlocks.map(({ sectionKey, legend, checked, setChecked }) => (
              <fieldset key={sectionKey} className="intervention-checklist-fieldset">
                <legend className="intervention-checklist-legend">{legend}</legend>
                <ul className="checklist intervention-checklist">
                  {pi.checklistItems.map((item) => (
                    <li key={`${sectionKey}-${item.id}`}>
                      <label className="check-row">
                        <input
                          type="checkbox"
                          checked={checked.has(item.id)}
                          onChange={() => toggleInterventionBucket(setChecked, item.id)}
                        />
                        <span>{item.label}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </fieldset>
            ))}

            <div className="problem-faculty-footer intervention-faculty-footer">
              <p className="sim-hint problem-faculty-hint">
                {g(
                  "priorityInterventionsFacultyHint",
                  "Open faculty category hints only if needed.",
                )}
              </p>
              <p className="section-label problem-faculty-section-label">
                {g(
                  "priorityInterventionsFacultyTitle",
                  "Faculty reference — intervention categories",
                )}
              </p>
              <button
                type="button"
                className="sim-btn"
                onClick={() => setShowInterventionReference((v) => !v)}
              >
                {showInterventionReference
                  ? g("hideFacultyReference", "교수 참고 목록 접기")
                  : g("showFacultyReference", "교수 참고 목록 펼치기")}
              </button>
              {showInterventionReference ? (
                <div className="sim-card stage-card reference-card problem-faculty-card">
                  <p>
                    <strong>Category hints:</strong>
                  </p>
                  <ul className="sim-list">
                    {pi.categoryHints.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </Panel>
        );
      }

      case "reassessment": {
        const rs = doc.reassessment;
        const tr = rs.treatmentResponse;
        const er = rs.escalationRedFlags;
        const fr = rs.facultyReference;
        const whyLabel = g("reassessmentRedFlagWhyLabel", "위험 근거·설명");

        return (
          <Panel title={stageLabels.reassessment.title} footer={<p className="sim-note subtle">{cp}</p>}>
            <p className="fac-inline">{rs.facilitatorPrompt}</p>

            <section className="reassessment-section">
              <h3 className="subheading">{tr.sectionTitle}</h3>
              {tr.intro ? <p className="sim-hint">{tr.intro}</p> : null}
              <div className="sim-card stage-card reassessment-data-card">
                <ul className="sim-list reassessment-data-list">
                  {tr.dataLines.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>

              <div className="learner-response-block">
                <label htmlFor="reassess-interpret" className="learner-field-label">
                  {tr.questionInterpret}
                </label>
                <textarea
                  id="reassess-interpret"
                  className="learner-textarea learner-textarea--compact"
                  rows={4}
                  value={reassessmentInterpret}
                  onChange={(e) => setReassessmentInterpret(e.target.value)}
                  placeholder={g(
                    "reassessmentInterpretPlaceholder",
                    "Interpret the clinical picture.",
                  )}
                />
              </div>
              <div className="learner-response-block">
                <label htmlFor="reassess-concern" className="learner-field-label">
                  {tr.questionConcern}
                </label>
                <textarea
                  id="reassess-concern"
                  className="learner-textarea learner-textarea--compact"
                  rows={4}
                  value={reassessmentConcern}
                  onChange={(e) => setReassessmentConcern(e.target.value)}
                  placeholder={g(
                    "reassessmentConcernPlaceholder",
                    "What concerns you?",
                  )}
                />
              </div>
              <div className="learner-response-block">
                <label htmlFor="reassess-interventions" className="learner-field-label">
                  {tr.questionInterventions}
                </label>
                <textarea
                  id="reassess-interventions"
                  className="learner-textarea learner-textarea--compact"
                  rows={5}
                  value={reassessmentInterventions}
                  onChange={(e) => setReassessmentInterventions(e.target.value)}
                  placeholder={g(
                    "reassessmentInterventionsPlaceholder",
                    "Interventions to provide.",
                  )}
                />
              </div>
            </section>

            <section className="reassessment-section reassessment-section--flags">
              <h3 className="subheading">{er.sectionTitle}</h3>
              <p className="fac-inline">{er.instructions}</p>
              <ul className="reassessment-flag-list">
                {er.items.map((item) => {
                  const checked = reassessmentRedFlagIds.has(item.id);
                  return (
                    <li key={item.id} className="reassessment-flag-item">
                      <label className="check-row reassessment-flag-row">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleReassessmentRedFlag(item.id)}
                        />
                        <span>{item.label}</span>
                      </label>
                      {checked ? (
                        <div className="reassessment-flag-rationale">
                          <label
                            htmlFor={`reassess-flag-${item.id}`}
                            className="learner-field-label secondary"
                          >
                            {whyLabel}
                          </label>
                          <textarea
                            id={`reassess-flag-${item.id}`}
                            className="learner-textarea learner-textarea--compact"
                            rows={3}
                            value={reassessmentRedFlagNotes[item.id] ?? ""}
                            onChange={(e) =>
                              setReassessmentRedFlagNote(item.id, e.target.value)
                            }
                            placeholder={g(
                              "reassessmentRedFlagWhyPlaceholder",
                              "Why is this finding dangerous?",
                            )}
                          />
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </section>

            {fr ? (
              <div className="problem-faculty-footer intervention-faculty-footer">
                <p className="sim-hint problem-faculty-hint">
                  {g(
                    "reassessmentFacultyHint",
                    "Open faculty reference only if needed.",
                  )}
                </p>
                <p className="section-label problem-faculty-section-label">
                  {g(
                    "reassessmentFacultyTitle",
                    "Faculty reference — monitoring & escalation",
                  )}
                </p>
                <button
                  type="button"
                  className="sim-btn"
                  onClick={() => setShowReassessmentFaculty((v) => !v)}
                >
                  {showReassessmentFaculty
                    ? g("hideFacultyReference", "교수 참고 목록 접기")
                    : g("showFacultyReference", "교수 참고 목록 펼치기")}
                </button>
                {showReassessmentFaculty ? (
                  <div className="sim-card stage-card reference-card problem-faculty-card">
                    <h4 className="subheading subheading--compact">After interventions — monitor</h4>
                    <ul className="sim-list">
                      {fr.afterDiuresisMonitor.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                    <h4 className="subheading subheading--compact">Escalation triggers</h4>
                    <ul className="sim-list">
                      {fr.escalationTriggers.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                    <h4 className="subheading subheading--compact">Reflective questions</h4>
                    <ul className="sim-list">
                      {fr.reflectiveQuestions.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            ) : null}
          </Panel>
        );
      }

      case "final_feedback": {
        const ff = doc.finalFeedback;
        const fd = ff.facultyDebrief;
        return (
          <Panel title={stageLabels.final_feedback.title}>
            {ff.intro ? <p className="fac-inline">{ff.intro}</p> : null}

            <div className="sim-card stage-card diagnosis-reveal final-feedback-case">
              <p className="final-feedback-case-line">
                <strong>{ff.caseDiagnosisLine}</strong>
              </p>
              <p className="final-feedback-instruction">{ff.postSimulationInstruction}</p>
              <p className="muted">{doc.meta.hiddenDiagnosisKo}</p>
            </div>

            <div className="export-responses-block">
              <p className="sim-hint export-responses-hint">
                {g(
                  "exportResponsesHint",
                  "작성 내용을 PDF로 저장하여 LMS나 과제함에 제출할 수 있습니다. (서버로 전송되지 않으며 브라우저에서만 파일이 만들어집니다.)",
                )}
              </p>
              <div className="export-responses-actions">
                <button
                  type="button"
                  className="sim-btn primary"
                  disabled={pdfExportBusy}
                  onClick={downloadLearnerResponses}
                >
                  {pdfExportBusy
                    ? g("exportPdfGenerating", "PDF 만드는 중…")
                    : g("exportResponsesButton", "내 답변 PDF로 저장")}
                </button>
              </div>
            </div>

            <div className="learner-response-block">
              <label htmlFor="final-med-hold" className="learner-field-label">
                {ff.questionMedicationHoldRestart}
              </label>
              <textarea
                id="final-med-hold"
                className="learner-textarea learner-textarea--compact"
                rows={5}
                value={finalFeedbackMed}
                onChange={(e) => setFinalFeedbackMed(e.target.value)}
                placeholder={g(
                  "finalFeedbackMedPlaceholder",
                  "Medication hold and restart rationale.",
                )}
              />
            </div>

            <div className="learner-response-block">
              <label htmlFor="final-consult" className="learner-field-label">
                {ff.questionConsultDiscussion}
              </label>
              <textarea
                id="final-consult"
                className="learner-textarea learner-textarea--compact"
                rows={5}
                value={finalFeedbackConsult}
                onChange={(e) => setFinalFeedbackConsult(e.target.value)}
                placeholder={g(
                  "finalFeedbackConsultPlaceholder",
                  "Consultations to discuss.",
                )}
              />
            </div>

            <div className="learner-response-block">
              <label htmlFor="final-strength" className="learner-field-label">
                {ff.questionSelfStrength}
              </label>
              <textarea
                id="final-strength"
                className="learner-textarea learner-textarea--compact"
                rows={4}
                value={finalFeedbackStrength}
                onChange={(e) => setFinalFeedbackStrength(e.target.value)}
                placeholder={g(
                  "finalFeedbackStrengthPlaceholder",
                  "What you did well.",
                )}
              />
            </div>

            <div className="learner-response-block">
              <label htmlFor="final-hardest" className="learner-field-label">
                {ff.questionHardestPart}
              </label>
              <textarea
                id="final-hardest"
                className="learner-textarea learner-textarea--compact"
                rows={4}
                value={finalFeedbackHardest}
                onChange={(e) => setFinalFeedbackHardest(e.target.value)}
                placeholder={g(
                  "finalFeedbackHardestPlaceholder",
                  "Most difficult aspect.",
                )}
              />
            </div>

            <p className="sim-hint legal-note">{ff.referencesNote}</p>

            {fd ? (
              <div className="problem-faculty-footer intervention-faculty-footer">
                <p className="sim-hint problem-faculty-hint">
                  {g(
                    "finalFeedbackFacultyHint",
                    "Facilitator-only debrief prompts.",
                  )}
                </p>
                <p className="section-label problem-faculty-section-label">
                  {g("finalFeedbackFacultyTitle", "Faculty debrief prompts")}
                </p>
                <button
                  type="button"
                  className="sim-btn"
                  onClick={() => setShowFinalFacultyDebrief((v) => !v)}
                >
                  {showFinalFacultyDebrief
                    ? g("hideFacultyReference", "교수 참고 목록 접기")
                    : g("showFacultyReference", "교수 참고 목록 펼치기")}
                </button>
                {showFinalFacultyDebrief ? (
                  <div className="sim-card stage-card reference-card problem-faculty-card">
                    <h4 className="subheading subheading--compact">Discussion prompts</h4>
                    <ul className="sim-list bullets-loose">
                      <li>
                        <strong>Strengths:</strong> {fd.strengthsPrompt}
                      </li>
                      <li>
                        <strong>Gaps:</strong> {fd.gapsPrompt}
                      </li>
                      <li>
                        <strong>Unsafe choices:</strong> {fd.unsafeChoicesPrompt}
                      </li>
                    </ul>
                    <h4 className="subheading subheading--compact">Recommended reasoning sequence</h4>
                    <ol className="sim-list ordered">
                      {fd.recommendedSequence.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ol>
                  </div>
                ) : null}
              </div>
            ) : null}
          </Panel>
        );
      }

      default:
        return null;
    }
  };

  return (
    <div className="layout clinical-app">
      <header className="sim-header app-header">
        <div>
          <h1>{doc.meta.title}</h1>
          <p className="muted">{doc.meta.subtitle}</p>
        </div>
        <div className="patient-chip" title={g("patientProfileHeading", "Patient profile")}>
          {patientSummary}
        </div>
      </header>

      {copdBanner ? (
        <div className="copd-banner">
          <strong>{doc.priorityInterventions.oxygenTeachingMoment.bannerTitle}</strong>
          <div>{doc.priorityInterventions.oxygenTeachingMoment.bannerText}</div>
        </div>
      ) : null}

      <div className="app-shell">
        <nav className="stage-nav" aria-label="Simulation stages">
          <ol>
            {doc.stageOrder.map((id, idx) => (
              <li key={id}>
                <button
                  type="button"
                  className={`stage-nav__btn ${idx === stageIdx ? "is-active" : ""} ${idx < stageIdx ? "is-past" : ""}`}
                  onClick={() => jumpStage(idx)}
                >
                  <span className="stage-nav__n">{idx + 1}</span>
                  <span className="stage-nav__t">{doc.stageLabels[id].title}</span>
                </button>
              </li>
            ))}
          </ol>
          <p className="stage-nav__hint muted">{doc.stageLabels[stageId].summary}</p>
        </nav>

        <div className="stage-main">
          {renderStageContent()}
          {simulationComplete && stageId === "final_feedback" ? (
            <p className="sim-completion-banner" role="status">
              {g("simulationCompleteMessage", "모두 완료되었습니다. 수고하셨습니다.")}
            </p>
          ) : null}
          <div className="stage-controls">
            <button type="button" className="sim-btn" disabled={stageIdx === 0} onClick={goPrev}>
              {g("prevStage", "Back")}
            </button>
            {stageId === "final_feedback" ? (
              <button
                type="button"
                className="sim-btn"
                disabled={pdfExportBusy}
                onClick={downloadLearnerResponses}
              >
                {pdfExportBusy
                  ? g("exportPdfGenerating", "PDF 만드는 중…")
                  : g("exportResponsesButtonShort", "답변 PDF 저장")}
              </button>
            ) : null}
            <button
              type="button"
              className="sim-btn primary"
              disabled={
                physicalExamBlocksContinue ||
                (stageId === "final_feedback" && simulationComplete)
              }
              onClick={() => {
                if (stageId === "final_feedback") {
                  setSimulationComplete(true);
                  return;
                }
                goNext();
              }}
            >
              {g("nextStage", "Complete stage & continue")}
            </button>
          </div>
          {physicalExamBlocksContinue && stageId === "physical_examination" ? (
            <p className="stage-gate-hint muted" role="status">
              {!examShown
                ? g(
                    "examPathoNeedExamFirst",
                    "먼저 신체진찰 소견을 확인하세요.",
                  )
                : pathophysiologyChoice === ""
                  ? g(
                      "examPathoPickOne",
                      "보기를 선택하세요. (1)만 다음 단계로 진행됩니다.",
                    )
                  : null}
            </p>
          ) : null}
        </div>
      </div>

      <footer className="sim-foot">
        <span>{doc.meta.localeNote}</span>
        <span className="sep">·</span>
        <span>
          시나리오: <code>src/data/*.json</code> 추가 후{" "}
          <code>?scenario=파일이름</code> 또는 <code>?scenario=meta.id</code> 로 열 수 있습니다. (
          <code>npm run dev</code> → localhost:5173)
        </span>
      </footer>
    </div>
  );
}
