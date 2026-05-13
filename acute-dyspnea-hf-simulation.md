면 숨이 더 차고 가슴이 답답하다.” 의식 alert.  
- **Facilitator 오프닝:** “환자를 처음 보았습니다. 우선 무엇을 확인하시겠습니까?”  
- **시작 시 진단 공개 금지.** 검사·활력·신체는 **요청 시에만** 제공.

---

## 2. 머신리더블 시나리오 (JSON)

```json
{
  "scenarioTitle": "Acute Dyspnea in an Older Adult With Heart Failure",
  "patient": {
    "age": 85,
    "sex": "male",
    "pastHistory": ["atrial fibrillation", "angina", "COPD", "asthma-COPD overlap"],
    "chiefComplaint": "dyspnea worsening when lying down",
    "mentalStatus": "alert"
  },
  "hiddenDiagnosis": "acute pulmonary edema due to acute decompensated HFrEF",
  "initialVitals": {
    "BP": "101/65",
    "PR": 105,
    "RR": 26,
    "BT": 38.4,
    "SpO2": "96%"
  },
  "historyResponses": {
    "onset": "오늘 저녁부터 숨이 찼습니다.",
    "orthopnea": "누우면 숨이 더 차서 앉아 있어야 합니다.",
    "chestPain": "양쪽 가슴이 답답하고 통증은 2/10 정도입니다.",
    "cough": "가래가 있는 기침이 있습니다.",
    "dyspneaOnExertion": "조금만 움직여도 숨이 찹니다.",
    "medication": "심장약, 이뇨제, 항응고제를 복용 중입니다."
  },
  "exam": {
    "lungSound": "bilateral crackles and coarse breathing sound",
    "edema": "mild lower extremity edema",
    "general": "dyspneic but alert"
  },
  "tests": {
    "EKG": "left bundle branch block pattern with wide QRS rhythm",
    "CXR": "cardiomegaly and pulmonary congestion",
    "lungUltrasound": "bilateral B-lines positive",
    "echo": "EF 20%, severe LV systolic dysfunction, IVC plethora positive",
    "ABGA": {
      "pH": 7.40,
      "PaCO2": 31.5,
      "PaO2": 60.3,
      "HCO3": 21.9
    },
    "labs": {
      "D-dimer": 205,
      "INR": 1.3,
      "BUN": 36.5,
      "Cr": 1.5,
      "Troponin I": 39.8,
      "NT-ProBNP": 6890
    }
  },
  "expectedProblems": [
    "acute pulmonary edema",
    "acute decompensated HFrEF",
    "possible pneumonia",
    "possible COPD exacerbation",
    "troponin elevation: ACS vs demand ischemia",
    "LBBB/wide QRS rhythm",
    "renal dysfunction"
  ],
  "priorityInterventions": [
    "high Fowler position",
    "continuous ECG and pulse oximetry",
    "controlled oxygen therapy if needed",
    "consider NIV if worsening respiratory distress",
    "IV furosemide",
    "strict I/O and urine output monitoring",
    "hold Entresto, Aldactone, Jardiance initially",
    "evaluate infection and consider antibiotics",
    "serial ECG and troponin",
    "cardiology consult",
    "consider ICU/CCU if unstable"
  ]
}
```

---

## 3. 환자 역할 응답 예시

- “오늘 저녁부터 숨이 찼어요. 누우면 더 숨이 막혀서 앉아 있게 돼요.”  
- “양쪽 가슴이 답답한 느낌이 있는데 통증은 심하지 않고 2점 정도예요.”  
- “기침이 나고 가래가 좀 있어요.”  
- “걸으면 더 숨이 차요.”

---

## 4. 활력징후 (VS) — 요청 시

| 항목 | 값 |
|------|-----|
| BP | 101/65 mmHg |
| PR | 105/min |
| RR | 26/min |
| BT | 38.4℃ |
| SpO₂ | 96% |
| Mental status | alert |

**Facilitator 질문:** “이 활력징후에서 우선적으로 주목해야 할 문제는 무엇입니까?”

**기대 답변:** tachypnea, fever, borderline BP, dyspnea despite SpO₂ 96%, elderly high-risk, acute respiratory/cardiac decompensation 가능성.

---

## 5. Stage 2 — Focused physical examination (요청 시)

- **Lung sound:** bilateral crackles, coarse breathing sound  
- **Respiration:** tachypneic, speaking in short sentences  
- **Chest discomfort:** bilateral chest tightness, NRS 2/10  
- **Peripheral edema:** mild lower-leg edema may be present  
- **Skin:** no cyanosis, but patient looks dyspneic  

**Facilitator 질문:** “양측 crackles와 누우면 심해지는 호흡곤란을 근거로 가장 먼저 의심해야 할 병태생리는 무엇입니까?”

**기대 답변:** pulmonary congestion, acute pulmonary edema, acute decompensated heart failure.

---

## 6. 검사 결과 카드 (요청 시에만)

### EKG (상세)

- LBBB pattern, wide QRS; rate ~105/min.  
- No obvious STEMI pattern; ischemia evaluation limited by LBBB.  
- Serial ECG and troponin follow-up needed.

**교육 포인트:** LBBB에서 ACS 판단 한계; chest tightness + troponin 상승 시 cardiology consult; demand ischemia vs ACS 감별.

### Chest PA & Lung ultrasound

- **CXR:** cardiomegaly, pulmonary congestion  
- **POCUS:** B-line positive bilaterally  

### Echo

- EF 20%, severe LV systolic dysfunction, IVC plethora positive  

### ABGA

| 항목 | 값 |
|------|-----|
| pH | 7.40 |
| PaCO₂ | 31.5 mmHg |
| PaO₂ | 60.3 mmHg |
| HCO₃⁻ | 21.9 mmol/L |

> SpO₂ vs PaO₂ 불일치 시 FiO₂·채혈 시점을 시나리오에서 고정해 두는 것을 권장.

### Lab

| 검사 | 결과 |
|------|------|
| D-dimer | 205 |
| INR | 1.3 |
| BUN / Cr | 36.5 / 1.5 |
| Troponin I | 39.8 |
| NT-proBNP | 6890 |

**해석 요지**

- NT-proBNP 상승 → 심부전 악화 강하게 지지  
- BUN/Cr → renal dysfunction / cardiorenal syndrome 가능성  
- Troponin → ACS, demand ischemia, acute HF-related myocardial injury 모두 고려  
- D-dimer → PE 강하게 시사하는 수준은 아님; 임상에 따라 판단  
- INR → apixaban 등 DOAC에서 항응고 효과 지표로 해석하면 안 됨  

---

## 7. 목표 문제 목록 (이 시점)

**Primary problem:** Acute pulmonary edema due to acute decompensated HFrEF  

**Active associated problems:**  
1. Hypoxemia and increased work of breathing  
2. Possible pneumonia or respiratory infection  
3. COPD / asthma-COPD overlap comorbidity  
4. LBBB / wide QRS and arrhythmia risk  
5. Troponin elevation: ACS vs demand ischemia  
6. Renal dysfunction / cardiorenal syndrome  
7. Borderline blood pressure  
8. Medication adjustment issue in acute HF  

**CAP 관련:** fever + productive cough → 감염 평가(CAP 권고: 진단·중증도·경험적 항생제)를 반드시 포함.

**흉부 X선 피드백:** pulmonary congestion은 HF와 맞지만, fever·productive cough로 **감염 가능성을 HF 악화와 병행 감별**했는지 확인.

---

## 8. 우선 중재 (Priority 1–6)

### Priority 1 — Immediate stabilization

- High Fowler’s position  
- Continuous ECG monitoring  
- Continuous pulse oximetry  
- Frequent BP monitoring  
- Two IV lines if needed  
- Strict I/O, assess urine output  
- Prepare for escalation if respiratory distress worsens  

**피드백 문구:** “좋습니다. 현재 환자는 alert이나 tachypnea가 있고 pulmonary congestion 소견이 있어 지속 감시가 필요합니다. 다음 중재는 무엇입니까?”

### Priority 2 — Breathing support

- Target 미달 또는 호흡 일 악화 시 controlled oxygen therapy  
- Pulmonary edema + respiratory distress 시 NIV/CPAP/BiPAP 고려  
- 중재 후 ABGA 반복  

**규칙:** 학습자가 **high-flow oxygen** 적용 시 → **COPD 병력 있음**을 알려 줌(목표 산소·ABGA 재평가 교육).

### Priority 3 — Decongestion (IV loop diuretic)

- Furosemide IV BID as ordered  
- Urine output, daily weight, strict I/O  
- Repeat BUN/Cr and electrolytes  
- Monitor BP, K, Mg, Na  
- Lung sound, dyspnea, RR, oxygen need  

**질문:** “이뇨제 투여 후 무엇을 평가하시겠습니까?”  

**기대:** 호흡곤란 완화, RR 감소, SpO₂/ABGA 개선, crackles 감소, urine output 증가, BP 유지, BUN/Cr 악화 여부, K/Mg 변화.

### Priority 4 — Medication review

**Hold initially:** Entresto, Aldactone, Jardiance  

**Rationale:** acute decompensated HF, borderline BP, renal dysfunction, possible infection/acute illness, volume·renal 재평가 필요.

**β-blocker:** shock, severe bradycardia, sustained hypotension, HF 악화 시 hold/감량 고려. 빈맥만 보고 증량하지 않음. bradycardia–tachycardia 병력 시 cardiology consult.

**Apixaban:** 목적(A-fib stroke prevention 등); active bleeding·긴급 침습·중증 신악화 없으면 continuation은 의사·심장내과와 확인; INR만으로 DOAC 효과 판단 금지.

### Priority 5 — R/O pneumonia & infection

- CBC with differential, CRP/PCT  
- Blood culture if indicated; sputum if adequate specimen  
- Repeat imaging if unclear  
- COVID/flu/virus if indicated  
- Lactate if sepsis/hypoperfusion suspected  
- Empiric antibiotics if pneumonia clinically suspected  

### Priority 6 — Consult & disposition

- **Cardiology:** EF, LV dysfunction, LBBB, troponin, arrhythmia history, GDMT, device/CRT after stabilization if criteria met  
- **Pulmonology/ID:** COPD/ACO, suspected pneumonia, persistent respiratory distress  
- **ICU/CCU:** 악화 저산소, NIV 필요, 저혈압, 의식 변화, 과소뇨, lactate 상승, 불안정 부정맥, 신기능 악화  

**심장재활:** 응급 첫 중재 아님. 급성 안정화·이뇨·약물 최적화·퇴원 계획 이후 소개.

---

## 9. Facilitator 공통 규칙

1. 처음에 진단 공개하지 않음  
2. 병력은 질문 시 환자 입장으로 응답  
3. 검사·활력·신체는 요청 시에만 제공  
4. 평가 → 문제 규명 → 감별 → 우선 중재 → 재평가 유도  
5. 각 행동 후: “다음으로 무엇을 확인하거나 시행하시겠습니까?”  
6. 비안전·저우선 중재 시 즉시 정정만 하지 말고 ABC·혈역학·산소·호흡곤란 원인 재점검 유도  
7. 막힐 때만 힌트  
8. 일차 문제·감별·우선 중재·근거·재평가 지표 진술 요구  
9. 종료 시 피드백: 강점·놓친 단서·비안전 선택·권장 임상추론 순서  

---

*파일 생성일: 시뮬레이션 패키지 통합본*# Acute Dyspnea in an Older Adult With Heart Failure — 시뮬레이션 패키지

## 1. 시나리오 개요

- **시나리오 제목:** Acute Dyspnea in an Older Adult With Heart Failure  
- **초기 화면 (학습자용):** 85세 남자, 오늘 저녁부터 숨이 차 응급실 내원. “누우
