# Clinical reasoning simulation (React)

**GitHub repository:** [APN_heart-failure](https://github.com/songry2010-coder/APN_heart-failure)

Static single-page app for advanced practice nursing learners. **Students only need a web browser** once the site is deployed. There is **no backend and no AI API** in this version.

Scenario content lives in **`src/data/clinical-scenario.json`** (bundled at build time; edit JSON then rebuild).

### 실행이 안 될 때 (Windows · `file://`)

프로젝트 폴더의 **`cursor/index.html`을 탐색기에서 더블클릭**하면 브라우저 주소가 `file:///.../cursor/index.html` 이 됩니다. 이 상태에서는 **정상 동작하지 않습니다.** 이 HTML은 **Vite가 `/src/main.tsx`를 변환·제공**해야 하는 개발용 엔트리이기 때문입니다.

**올바른 방법:**

1. **개발 중:** 프로젝트 폴더에서 `npm install` 후 **`npm run dev`** → 터미널에 나온 주소(예: `http://localhost:5173`)를 여세요.
2. **빌드 결과 확인:** `npm run build` 후 **`npm run preview`** → `http://localhost:4173` 등으로 열립니다. (`dist/index.html`도 브라우저만으로 `file://` 열면 Chrome 등에서 모듈 제한으로 실패할 수 있어 **preview 사용을 권장**합니다.)

## Who runs Node.js?

| Role | Node.js needed? |
|------|-----------------|
| Faculty / developer (build & deploy) | **Yes** — install [Node.js LTS](https://nodejs.org/) |
| Students using the hosted URL | **No** |

## Build (production static files)

From this project folder:

```bash
npm install
npm run build
```

Output: **`dist/`** — upload these files to any static host (or use the Git/Vercel/Netlify flows below).

Preview locally after build:

```bash
npm run preview
```

## Deploy

### Netlify

- Connect the repo or drag-and-drop the **`dist`** folder after `npm run build`.
- **Build settings:** command `npm run build`, publish directory **`dist`** (already set in `netlify.toml`).
- SPA fallback: `public/_redirects` is copied into `dist` so all routes serve `index.html`.

### Vercel

- Import the repo; Vercel detects Vite.
- **`vercel.json`** rewrites requests to `index.html` for SPA behavior.

### GitHub Pages (project site: `https://username.github.io/repo-name/`)

1. Set the Vite base path to your repository name (leading and trailing slashes).

   **Option A — `.env.production` (recommended):**

   ```
   VITE_BASE=/your-repo-name/
   ```

   Then run `npm run build`.

   **Option B — shell:**

   ```powershell
   $env:VITE_BASE="/your-repo-name/"; npm run build
   ```

2. Optional SPA fallback for direct URL refreshes:

   ```bash
   npm run build:gh-pages
   ```

   This runs `vite build` and copies `dist/index.html` to **`dist/404.html`** (GitHub Pages uses `404.html` for unknown paths).

3. Publish the contents of **`dist`** to the `gh-pages` branch or GitHub Actions “Pages” artifact.

### University / generic static server

Upload everything inside **`dist`** to the web root (or a subdirectory matching `VITE_BASE` if you set one). Ensure the server serves `index.html` for missing paths if you add client-side routing later.

## Scenario authoring

1. Edit **`src/data/clinical-scenario.json`** (single source of truth).
2. Keep the same top-level keys expected by the app (`meta`, `stageOrder`, `stageLabels`, stage sections, `uiStrings`).
3. Run **`npm run build`** so the updated JSON is embedded in **`dist/`** assets.
4. Update **`src/types/clinicalScenario.ts`** only if you add new fields (optional but keeps TypeScript accurate).

### ECG / Chest X-ray 이미지

- **파일 위치:** `public/image/` 또는 `public/img/` (예: `public/image/EKG.png`). 빌드 시 `dist/image/` 등으로 그대로 복사됩니다.
- **시나리오 연결:** `src/data/clinical-scenario.json`의 `diagnosticTests.tests.ekg` 또는 `.cxr`에 선택 필드를 추가합니다:
  - `imageSrc`: `public` 기준 경로, **앞의 `/` 없이** — 예: `"img/ecg.png"`
  - `imageAlt`: 스크린 리더용 설명 (권장)
  - `imageCaption`: 그림 아래 짧은 설명 (선택)
- 텍스트 bullet(`lines`)은 그대로 두면 이미지 **아래**에 이어서 표시됩니다. 이미지 없이 텍스트만 쓰려면 `imageSrc`를 넣지 않으면 됩니다.
- 자세한 안내: **`public/img/README.txt`**

## Stack

- React 18 + TypeScript + Vite 5
- **Default `vite.config.ts` `base`:** `./` for portable relative asset URLs. Override with **`VITE_BASE`** when deploying to a subdirectory (e.g. GitHub Project Pages).
