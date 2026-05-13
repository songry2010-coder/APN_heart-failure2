import { useMemo, useSyncExternalStore } from "react";
import ClinicalReasoningSimulator from "./components/ClinicalReasoningSimulator";
import { resolveScenarioForSearch } from "./scenarioRegistry";
import "./App.css";

function subscribeSearch(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
}

function getSearchSnapshot() {
  return window.location.search;
}

function getServerSearchSnapshot() {
  return "";
}

export default function App() {
  const search = useSyncExternalStore(subscribeSearch, getSearchSnapshot, getServerSearchSnapshot);
  const resolved = useMemo(() => resolveScenarioForSearch(search), [search]);

  if (!resolved.ok) {
    return (
      <div className="layout scenario-open-error">
        <h1 className="scenario-open-error__title">시나리오를 열 수 없습니다</h1>
        <p className="muted">{resolved.message}</p>
        <p>
          주소 예: <code className="scenario-open-error__code">?scenario=clinical-scenario</code> 또는{" "}
          <code className="scenario-open-error__code">?scenario=acute-dyspnea-hf-001</code>
        </p>
        <h2 className="scenario-open-error__sub">등록된 시나리오</h2>
        {resolved.available.length === 0 ? (
          <p className="muted">등록된 항목이 없습니다.</p>
        ) : (
          <ul className="scenario-open-error__list">
            {resolved.available.map((row) => (
              <li key={row.metaId}>
                <a href={`?scenario=${encodeURIComponent(row.fileBase)}`}>{row.title}</a>
                <span className="muted">
                  {" "}
                  (<code>{row.fileBase}.json</code> · <code>{row.metaId}</code>)
                </span>
              </li>
            ))}
          </ul>
        )}
        <p>
          <a className="scenario-open-error__link" href="?">
            기본 시나리오로 열기
          </a>
        </p>
      </div>
    );
  }

  return (
    <ClinicalReasoningSimulator
      key={resolved.document.meta.id}
      scenarioDocument={resolved.document}
    />
  );
}
