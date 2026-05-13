이미지 넣는 위치 (Vite / 이 프로젝트)
====================================

폴더:  프로젝트루트/public/image/
       예) ...\cursor\public\image\

현재 파일명 (clinical-scenario.json 과 반드시 일치해야 함):
  - EKG.JPG
  - Chest X ray_ER.JPG

주의:
  - 파일은 반드시 **public/image/** 안에 두세요. src/ 나 다른 곳이 아닙니다.
  - 확장자(.JPG / .png 등)·대소문자(EKG vs ekg)가 JSON 의 imageSrc 와 같아야 합니다.
  - 이름을 바꾸면 JSON 의 "imageSrc" 도 같이 수정하세요.

브라우저에서 직접 열어 확인 (개발 서버 실행 중):
  http://localhost:5173/image/EKG.JPG

열리면 경로는 맞고, 안 열리면 파일 위치·이름을 다시 확인하세요.
