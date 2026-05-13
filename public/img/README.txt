진단 검사 이미지 (12-lead ECG, Chest PA 등) 업로드 위치
================================================

현재 과제용 파일은 상위 폴더 **public/image/** 를 사용합니다 (EKG.png, Chest X ray_ER.png).

1) PNG, JPG, WebP, SVG 는 **public/img/** 또는 **public/image/** 에 둘 수 있습니다.
   예: ecg.png, cxr.png

2) src/data/clinical-scenario.json 에서 diagnosticTests.tests.ekg 또는 .cxr 에
   다음 필드를 추가합니다 (선택):

   "imageSrc": "img/ecg.png"
   "imageAlt": "접근성용 대체 텍스트"
   "imageCaption": "그림 아래 설명 (선택)"

   imageSrc 는 public 폴더 기준 상대 경로이며 앞에 / 를 붙이지 않습니다.

3) npm run dev 또는 npm run build 후 dist 에도 동일 경로로 복사됩니다.

저작권: 교육용 이미지 사용 권한이 있는 자료만 넣으세요.
