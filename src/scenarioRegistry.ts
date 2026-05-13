import type { ClinicalScenarioDocument } from "./types/clinicalScenario";

const modules = import.meta.glob<{ default: ClinicalScenarioDocument }>("./data/*.json", {
  eager: true,
});

function fileBaseFromPath(path: string): string {
  const seg = path.split("/").pop() ?? path;
  return seg.replace(/\.json$/i, "");
}

export type ScenarioListItem = {
  fileBase: string;
  metaId: string;
  title: string;
};

export function listScenarioOptions(): ScenarioListItem[] {
  return Object.entries(modules).map(([path, mod]) => ({
    fileBase: fileBaseFromPath(path),
    metaId: mod.default.meta.id,
    title: mod.default.meta.title,
  }));
}

export type ResolveScenarioResult =
  | { ok: true; document: ClinicalScenarioDocument }
  | { ok: false; message: string; available: ScenarioListItem[] };

export function resolveScenarioForSearch(search: string): ResolveScenarioResult {
  const available = listScenarioOptions();
  const keys = Object.keys(modules);

  if (keys.length === 0) {
    return {
      ok: false,
      message: "src/data 폴더에 시나리오 JSON(*.json)이 없습니다.",
      available,
    };
  }

  const qs = search.startsWith("?") ? search.slice(1) : search;
  const raw = new URLSearchParams(qs).get("scenario")?.trim();

  if (!raw) {
    const defaultKey =
      keys.find((p) => fileBaseFromPath(p) === "clinical-scenario") ?? keys[0];
    return { ok: true, document: modules[defaultKey].default };
  }

  const withoutJson = raw.replace(/\.json$/i, "");

  for (const [path, mod] of Object.entries(modules)) {
    const base = fileBaseFromPath(path);
    if (base === raw || base === withoutJson) {
      return { ok: true, document: mod.default };
    }
  }

  for (const mod of Object.values(modules)) {
    if (mod.default.meta.id === raw) {
      return { ok: true, document: mod.default };
    }
  }

  return {
    ok: false,
    message: `알 수 없는 scenario 값입니다: "${raw}"`,
    available,
  };
}
