/**
 * Acute Dyspnea HF Simulation — client-side logic
 * companion: acute-dyspnea-hf-simulation.html
 */
(function () {
  'use strict';

  const SCENARIO = {
    title: 'Acute Dyspnea in an Older Adult With Heart Failure',
    opening:
      '85세 남자 환자가 오늘 저녁부터 숨이 차서 응급실에 내원하였습니다. 환자는 “누우면 숨이 더 차고 가슴이 답답하다”고 말합니다. 현재 의식은 alert입니다.',
    facilitatorOpen: '환자를 처음 보았습니다. 우선 무엇을 확인하시겠습니까?',
    hiddenDiagnosis: '급성 폐부종 (acute pulmonary edema) — acute decompensated HFrEF',
    vitals: {
      BP: '101/65 mmHg',
      PR: '105/min',
      RR: '26/min',
      BT: '38.4℃',
      SpO2: '96%',
      mental: 'alert',
    },
    vsQuestion: '이 활력징후에서 우선적으로 주목해야 할 문제는 무엇입니까?',
    history: [
      { id: 'onset', label: '발병·경과', text: '오늘 저녁부터 숨이 찼어요.' },
      { id: 'orthopnea', label: '체위(orthopnea)', text: '누우면 더 숨이 막혀서 앉아 있게 돼요.' },
      { id: 'chest', label: '흉부 증상', text: '양쪽 가슴이 답답한 느낌인데 통증은 심하지 않고 2점 정도예요.' },
      { id: 'cough', label: '기침·객담', text: '기침이 나고 가래가 좀 있어요.' },
      { id: 'exertion', label: '운동 시 호흡', text: '걸으면 더 숨이 차요.' },
      { id: 'meds', label: '약물', text: '심장약, 이뇨제, 항응고제를 먹고 있어요.' },
    ],
    exam: {
      title: 'Focused physical examination',
      items: [
        'Lung sound: bilateral crackles, coarse breathing sound',
        'Respiration: tachypneic, speaking in short sentences',
        'Chest discomfort: bilateral chest tightness, NRS 2/10',
        'Peripheral edema: mild lower-leg edema may be present',
        'Skin: no cyanosis, but patient looks dyspneic',
      ],
    },
    pathoQuestion:
      '양측 crackles와 누우면 심해지는 호흡곤란을 근거로 가장 먼저 의심해야 할 병태생리는 무엇입니까?',
    tests: {
      ekg: [
        'Left bundle branch block pattern, wide QRS rhythm',
        'Rate approximately 105/min',
        'No obvious STEMI pattern; ischemia evaluation is limited by LBBB',
        'Serial ECG and troponin follow-up are needed',
      ],
      cxr: ['Cardiomegaly', 'Pulmonary congestion'],
      lungUs: ['B-line positive bilaterally (lung ultrasound)'],
      echo: ['EF 20%', 'Severe LV systolic dysfunction', 'IVC plethora positive'],
      abga: { pH: 7.4, PaCO2: 31.5, PaO2: 60.3, HCO3: 21.9 },
      labs: [
        ['D-dimer', '205'],
        ['INR', '1.3'],
        ['BUN / Cr', '36.5 / 1.5'],
        ['Troponin I', '39.8'],
        ['NT-proBNP', '6890'],
      ],
    },
    copdNotice:
      'Facilitator 알림: 이 환자는 COPD 병력이 있습니다. 고유량·고농도 산소 적용 시 목표 SpO₂·ABGA 재평가를 계획하십시오.',
    nextPrompt: '다음으로 무엇을 확인하거나 시행하시겠습니까?',
  };

  const state = {
    revealed: new Set(),
    historyShown: new Set(),
    copdFlag: false,
    highFlowLogged: false,
    diagnosisShown: false,
  };

  const els = {};

  function init() {
    els.feed = document.getElementById('sim-feed');
    els.copdBanner = document.getElementById('copd-banner');
    els.btnDiagnosis = document.getElementById('btn-show-diagnosis');
    els.diagnosisPanel = document.getElementById('diagnosis-panel');

    document.querySelectorAll('[data-reveal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        reveal(btn.getAttribute('data-reveal'));
      });
    });

    document.querySelectorAll('[data-history]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        showHistory(btn.getAttribute('data-history'));
      });
    });

    var hf = document.getElementById('btn-high-flow');
    if (hf) {
      hf.addEventListener('click', onHighFlow);
    }

    if (els.btnDiagnosis) {
      els.btnDiagnosis.addEventListener('click', showDiagnosis);
    }
  }

  function appendCard(title, bodyHtml, meta) {
    var card = document.createElement('article');
    card.className = 'sim-card';
    if (meta && meta.tag) {
      card.dataset.tag = meta.tag;
    }
    card.innerHTML =
      '<h3 class="sim-card__title">' +
      escapeHtml(title) +
      '</h3><div class="sim-card__body">' +
      bodyHtml +
      '</div>' +
      '<p class="sim-card__next">' +
      escapeHtml(SCENARIO.nextPrompt) +
      '</p>';
    els.feed.appendChild(card);
    card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function reveal(key) {
    if (state.revealed.has(key)) {
      return;
    }
    state.revealed.add(key);

    switch (key) {
      case 'vitals': {
        var v = SCENARIO.vitals;
        var rows =
          '<table class="sim-table"><tbody>' +
          row('BP', v.BP) +
          row('PR', v.PR) +
          row('RR', v.RR) +
          row('BT', v.BT) +
          row('SpO₂', v.SpO2) +
          row('의식', v.mental) +
          '</tbody></table>' +
          '<p class="sim-note"><strong>Facilitator 질문:</strong> ' +
          escapeHtml(SCENARIO.vsQuestion) +
          '</p>';
        appendCard('활력징후 (VS)', rows);
        break;
      }
      case 'exam': {
        var lis = SCENARIO.exam.items.map(function (t) {
          return '<li>' + escapeHtml(t) + '</li>';
        });
        var body =
          '<ul class="sim-list">' +
          lis.join('') +
          '</ul>' +
          '<p class="sim-note"><strong>Facilitator 질문:</strong> ' +
          escapeHtml(SCENARIO.pathoQuestion) +
          '</p>';
        appendCard('신체진찰 (청진·관찰)', body);
        break;
      }
      case 'ekg': {
        var lines = SCENARIO.tests.ekg.map(function (t) {
          return '<li>' + escapeHtml(t) + '</li>';
        });
        appendCard(
          '12-lead ECG',
          '<ul class="sim-list">' + lines.join('') + '</ul>'
        );
        break;
      }
      case 'cxr': {
        var cx = SCENARIO.tests.cxr.map(function (t) {
          return '<li>' + escapeHtml(t) + '</li>';
        });
        appendCard('Chest PA', '<ul class="sim-list">' + cx.join('') + '</ul>');
        break;
      }
      case 'lungus': {
        var lu = SCENARIO.tests.lungUs.map(function (t) {
          return '<li>' + escapeHtml(t) + '</li>';
        });
        appendCard(
          'Lung ultrasound',
          '<ul class="sim-list">' + lu.join('') + '</ul>'
        );
        break;
      }
      case 'abga': {
        var a = SCENARIO.tests.abga;
        var tb =
          '<table class="sim-table"><tbody>' +
          row('pH', a.pH) +
          row('PaCO₂ (mmHg)', a.PaCO2) +
          row('PaO₂ (mmHg)', a.PaO2) +
          row('HCO₃⁻ (mmol/L)', a.HCO3) +
          '</tbody></table>' +
          '<p class="sim-hint">FiO₂·채혈 시점을 기록하면 SpO₂와 해석이 일치하기 쉽습니다.</p>';
        appendCard('ABGA', tb);
        break;
      }
      case 'labs': {
        var labRows = SCENARIO.tests.labs
          .map(function (pair) {
            return row(pair[0], pair[1]);
          })
          .join('');
        var note =
          '<p class="sim-hint">단위·참고치는 기관 기준으로 해석하십시오. INR만으로 DOAC 효과를 판단하지 않습니다.</p>';
        appendCard(
          'Laboratory',
          '<table class="sim-table"><tbody>' + labRows + '</tbody></table>' + note
        );
        break;
      }
      case 'echo': {
        var ec = SCENARIO.tests.echo.map(function (t) {
          return '<li>' + escapeHtml(t) + '</li>';
        });
        appendCard(
          'Echocardiography',
          '<ul class="sim-list">' + ec.join('') + '</ul>'
        );
        break;
      }
      default:
        state.revealed.delete(key);
        return;
    }

    markBtnDone(key);
  }

  function row(label, val) {
    return (
      '<tr><th scope="row">' +
      escapeHtml(label) +
      '</th><td>' +
      escapeHtml(String(val)) +
      '</td></tr>'
    );
  }

  function markBtnDone(key) {
    var btn = document.querySelector('[data-reveal="' + key + '"]');
    if (btn) {
      btn.classList.add('is-done');
      btn.setAttribute('disabled', 'disabled');
    }
  }

  function showHistory(id) {
    if (state.historyShown.has(id)) {
      return;
    }
    var item = SCENARIO.history.find(function (h) {
      return h.id === id;
    });
    if (!item) {
      return;
    }
    state.historyShown.add(id);
    appendCard('병력 — ' + item.label, '<p class="sim-quote">“' + escapeHtml(item.text) + '”</p>');

    var btn = document.querySelector('[data-history="' + id + '"]');
    if (btn) {
      btn.classList.add('is-done');
    }
  }

  function onHighFlow() {
    if (!state.copdFlag) {
      state.copdFlag = true;
      els.copdBanner.hidden = false;
      els.copdBanner.textContent = SCENARIO.copdNotice;
    }
    if (!state.highFlowLogged) {
      state.highFlowLogged = true;
      appendCard(
        '중재 기록 (학습자)',
        '<p>고유량 산소 적용을 시행하겠다고 하였습니다. 상단에 COPD 관련 Facilitator 알림이 표시됩니다.</p>'
      );
    }
  }

  function showDiagnosis() {
    if (state.diagnosisShown) {
      return;
    }
    state.diagnosisShown = true;
    els.diagnosisPanel.hidden = false;
    els.diagnosisPanel.innerHTML =
      '<p><strong>숨겨진 진단 (디브리핑용):</strong> ' +
      escapeHtml(SCENARIO.hiddenDiagnosis) +
      '</p>';
    if (els.btnDiagnosis) {
      els.btnDiagnosis.setAttribute('disabled', 'disabled');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
