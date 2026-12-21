/* اختبار تدريبي - الصف الثالث
   كل حاجة محلية في المتصفح: مفيش سيرفر، مفيش تسجيل، مفيش إرسال بيانات. */
(function () {
  "use strict";

  var STORE_KEY = "g3-exam-v1";
  var TOTAL = 24;

  var data = null;
  var questions = [];        // 24 سؤال بالترتيب
  var state = null;          // { name, spec, answers: [24], idx, done }
  var storageOk = true;

  var el = {};
  ["screen-start", "screen-exam", "screen-result", "screen-review",
   "start-form", "student-name", "name-error", "spec-error",
   "resume-box", "resume-meta", "btn-resume", "btn-discard",
   "q-counter", "answered-count", "bar-fill", "q-subject", "q-text", "q-options",
   "btn-prev", "btn-next", "btn-submit",
   "result-name", "score-num", "score-pct", "score-msg", "score-ring", "breakdown",
   "wrong-wrap", "wrong-title", "wrong-list",
   "btn-review-all", "btn-restart", "review-list", "btn-back-result", "btn-back-result-2",
   "confirm", "confirm-body", "btn-cancel-submit", "btn-confirm-submit", "load-error"
  ].forEach(function (id) {
    el[id] = document.getElementById(id);
  });

  /* ---------- أدوات ---------- */
  function arabicRatio(s) {
    var ar = (s.match(/[\u0600-\u06FF]/g) || []).length;
    var la = (s.match(/[A-Za-z]/g) || []).length;
    return la > ar;
  }

  function isLtr(s) { return arabicRatio(s); }

  // يمنع إن نقط آخر السؤال تنزل لوحدها في سطر جديد
  function tight(s) { return String(s).replace(/ ([.\u2026]{2,})/g, "\u00A0$1"); }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function show(screen) {
    ["screen-start", "screen-exam", "screen-result", "screen-review"].forEach(function (id) {
      el[id].hidden = id !== screen;
    });
    window.scrollTo(0, 0);
  }

  function save() {
    if (!storageOk) return;
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (e) {
      storageOk = false;
    }
  }

  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return null;
      var s = JSON.parse(raw);
      if (!s || typeof s !== "object") return null;
      if (!Array.isArray(s.answers) || s.answers.length !== TOTAL) return null;
      if (s.spec !== "programming" && s.spec !== "communications" && s.spec !== "networks") return null;
      return s;
    } catch (e) {
      return null;
    }
  }

  function clear() {
    try { localStorage.removeItem(STORE_KEY); } catch (e) {}
  }

  /* ---------- بناء الأسئلة ---------- */
  function buildQuestions(spec) {
    var g = data.general.map(function (q) { return q; });
    var sp = data.specializations[spec].questions;
    questions = g.concat(sp).map(function (q, i) {
      return {
        n: i + 1,
        subject: q.subject,
        text: q.text,
        options: q.options,
        answer: q.answer,
        isSpec: i >= data.general.length
      };
    });
  }

  /* ---------- شاشة البداية ---------- */
  function initStart() {
    var saved = load();
    if (saved && !saved.done && saved.answers.some(function (a) { return a !== null; })) {
      var answered = saved.answers.filter(function (a) { return a !== null; }).length;
      el["resume-meta"].textContent =
        saved.name + " - " + data.specializations[saved.spec].name +
        " - جاوبت " + answered + " من " + TOTAL + " - وقفت عند السؤال " + (saved.idx + 1);
      el["resume-box"].hidden = false;
      el["btn-resume"].onclick = function () {
        state = saved;
        buildQuestions(state.spec);
        el["resume-box"].hidden = true;
        renderQuestion();
        show("screen-exam");
      };
      el["btn-discard"].onclick = function () {
        clear();
        el["resume-box"].hidden = true;
        el["student-name"].value = saved.name || "";
        var r = document.querySelector('input[name="spec"][value="' + saved.spec + '"]');
        if (r) r.checked = true;
      };
    }

    el["start-form"].addEventListener("submit", function (ev) {
      ev.preventDefault();
      var name = (el["student-name"].value || "").trim().replace(/\s+/g, " ");
      var picked = document.querySelector('input[name="spec"]:checked');
      var ok = true;

      if (!name) {
        el["name-error"].hidden = false;
        el["student-name"].focus();
        ok = false;
      } else {
        el["name-error"].hidden = true;
      }

      if (!picked) {
        el["spec-error"].hidden = false;
        ok = false;
      } else {
        el["spec-error"].hidden = true;
      }

      if (!ok) return;

      state = { name: name, spec: picked.value, answers: new Array(TOTAL).fill(null), idx: 0, done: false };
      buildQuestions(state.spec);
      save();
      el["resume-box"].hidden = true;
      renderQuestion();
      show("screen-exam");
    });

    el["student-name"].addEventListener("input", function () {
      if (el["student-name"].value.trim()) el["name-error"].hidden = true;
    });
    Array.prototype.forEach.call(document.querySelectorAll('input[name="spec"]'), function (r) {
      r.addEventListener("change", function () { el["spec-error"].hidden = true; });
    });

    show("screen-start");
  }

  /* ---------- عرض السؤال ---------- */
  function renderQuestion() {
    var q = questions[state.idx];
    var answered = state.answers.filter(function (a) { return a !== null; }).length;

    el["q-counter"].textContent = "السؤال " + q.n + " من " + TOTAL;
    el["answered-count"].textContent = answered + " مجاب";
    el["bar-fill"].style.width = ((state.idx + 1) / TOTAL * 100).toFixed(1) + "%";
    var bar = el["bar-fill"].parentNode;
    bar.setAttribute("aria-valuenow", String(state.idx + 1));

    el["q-subject"].textContent = q.subject + (q.isSpec ? " - تخصص" : " - عام");

    el["q-text"].textContent = tight(q.text);
    el["q-text"].className = "q-text" + (isLtr(q.text) ? " ltr" : "");

    var box = el["q-options"];
    box.innerHTML = "";
    q.options.forEach(function (opt, i) {
      var label = document.createElement("label");
      label.className = "opt";

      var input = document.createElement("input");
      input.type = "radio";
      input.name = "q" + q.n;
      input.value = String(i);
      input.checked = state.answers[state.idx] === i;

      var body = document.createElement("span");
      body.className = "opt-body";

      var mark = document.createElement("span");
      mark.className = "opt-mark";
      mark.setAttribute("aria-hidden", "true");
      mark.textContent = ["أ", "ب", "ج", "د"][i];

      var txt = document.createElement("span");
      txt.className = "opt-text" + (isLtr(opt) ? " ltr" : "");
      txt.textContent = tight(opt);

      body.appendChild(mark);
      body.appendChild(txt);
      label.appendChild(input);
      label.appendChild(body);

      input.addEventListener("change", function () {
        state.answers[state.idx] = i;
        save();
        var a = state.answers.filter(function (x) { return x !== null; }).length;
        el["answered-count"].textContent = a + " مجاب";
      });

      box.appendChild(label);
    });

    el["btn-prev"].disabled = state.idx === 0;

    var last = state.idx === TOTAL - 1;
    el["btn-next"].hidden = last;
    el["btn-submit"].hidden = !last;
  }

  function go(delta) {
    var next = state.idx + delta;
    if (next < 0 || next >= TOTAL) return;
    state.idx = next;
    save();
    renderQuestion();
  }

  /* ---------- إرسال النتيجة للشيت (في الخلفية) ---------- */
  function sendResult(score, pct) {
    var cfg = window.EXAM_CONFIG || {};
    var url = cfg.resultsEndpoint;
    if (!url) return;                 // مفيش لينك = مفيش إرسال
    var payload = {
      name: state.name,
      specialization: data.specializations[state.spec].name,
      score: score,
      total: TOTAL,
      percentage: pct,
      timestamp: new Date().toISOString()
    };
    try {
      // text/plain + no-cors: مفيش preflight، والصفحة مش بتستنى الرد
      fetch(url, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
        keepalive: true
      }).catch(function () {});
    } catch (e) {
      // أي خطأ في الإرسال ميتأثرش على عرض النتيجة
    }
  }

  /* ---------- التسليم ---------- */
  function askSubmit() {
    var blanks = state.answers.filter(function (a) { return a === null; }).length;
    el["confirm-body"].textContent = blanks === 0
      ? "جاوبت كل الأسئلة. بعد التسليم مش هتقدر تغيّر إجاباتك."
      : "لسه فيه " + blanks + " سؤال من غير إجابة. بعد التسليم مش هتقدر تغيّر إجاباتك.";
    el["confirm"].hidden = false;
    el["btn-cancel-submit"].focus();
  }

  function doSubmit() {
    el["confirm"].hidden = true;
    state.done = true;
    save();
    renderResult();
    show("screen-result");
  }

  /* ---------- النتيجة ---------- */
  function renderResult() {
    var score = 0, genScore = 0, specScore = 0, wrong = [];
    questions.forEach(function (q, i) {
      var mine = state.answers[i];
      var ok = mine !== null && mine === q.answer;
      if (ok) {
        score++;
        if (q.isSpec) specScore++; else genScore++;
      } else {
        wrong.push(i);
      }
    });

    var pct = Math.round(score / TOTAL * 100);

    sendResult(score, pct);
    el["result-name"].textContent = state.name + " - " + data.specializations[state.spec].name;
    el["score-num"].textContent = String(score);
    el["score-pct"].textContent = pct + "%";
    el["score-ring"].className = "score-ring " + (pct >= 50 ? "good" : "bad");

    var msg;
    if (pct === 100) msg = "علامة كاملة، ماشاء الله.";
    else if (pct >= 90) msg = "ممتاز، باقي تفاصيل صغيرة.";
    else if (pct >= 75) msg = "كويس، راجع الأسئلة اللي غلطت فيها.";
    else if (pct >= 50) msg = "محتاج مراجعة، شوف الأسئلة اللي تحت.";
    else msg = "محتاج تراجع الوحدات تاني، وابدأ من الأسئلة اللي تحت.";
    el["score-msg"].textContent = msg;

    el["breakdown"].innerHTML =
      '<div><span class="k">الأسئلة العامة (12)</span><span class="v">' + genScore + " من 12</span></div>" +
      '<div><span class="k">أسئلة التخصص (12)</span><span class="v">' + specScore + " من 12</span></div>";

    el["wrong-title"].textContent = wrong.length === 0
      ? "مفيش أسئلة غلط"
      : "الأسئلة الغلط (" + wrong.length + ")";

    if (wrong.length === 0) {
      el["wrong-list"].innerHTML = '<div class="wrong-item ok"><p class="wrong-q">كل الإجابات صح.</p></div>';
    } else {
      el["wrong-list"].innerHTML = wrong.map(function (i) {
        var q = questions[i];
        var mine = state.answers[i];
        return '<div class="wrong-item">' +
          '<div class="wrong-head"><span>سؤال ' + q.n + "</span><span>" + esc(q.subject) + "</span></div>" +
          '<p class="wrong-q' + (isLtr(q.text) ? " ltr" : "") + '">' + esc(tight(q.text)) + "</p>" +
          '<p class="ans-row mine"><span class="lbl">إجابتك:</span><span class="val' +
            (mine !== null && isLtr(q.options[mine]) ? " ltr" : "") + '">' +
            (mine === null ? "لم تجب" : esc(tight(q.options[mine]))) + "</span></p>" +
          '<p class="ans-row right"><span class="lbl">الإجابة الصحيحة:</span><span class="val' +
            (isLtr(q.options[q.answer]) ? " ltr" : "") + '">' + esc(tight(q.options[q.answer])) + "</span></p>" +
          "</div>";
      }).join("");
    }
  }

  /* ---------- مراجعة كل الأسئلة ---------- */
  function renderReview() {
    el["review-list"].innerHTML = questions.map(function (q, i) {
      var mine = state.answers[i];
      var cls = mine === null ? "blank" : (mine === q.answer ? "correct" : "wrong");
      var opts = q.options.map(function (opt, k) {
        var c = "rev-opt";
        var mk = "";
        if (k === q.answer) { c += " is-right"; mk = "✓"; }
        else if (k === mine) { c += " is-mine-wrong"; mk = "✕"; }
        return '<div class="' + c + '"><span class="' + (isLtr(opt) ? "ltr" : "") + '">' +
          esc(tight(opt)) + '</span><span class="mk">' + mk + "</span></div>";
      }).join("");
      return '<div class="rev-item ' + cls + '">' +
        '<div class="wrong-head"><span>سؤال ' + q.n + "</span><span>" + esc(q.subject) + "</span></div>" +
        '<p class="wrong-q' + (isLtr(q.text) ? " ltr" : "") + '">' + esc(tight(q.text)) + "</p>" + opts + "</div>";
    }).join("");
  }

  /* ---------- تحذير قبل الخروج ---------- */
  window.addEventListener("beforeunload", function (ev) {
    if (!state || state.done) return;
    var started = state.answers.some(function (a) { return a !== null; }) || state.idx > 0;
    if (!started) return;
    ev.preventDefault();
    ev.returnValue = "";
    return "";
  });

  /* ---------- التشغيل ---------- */
  el["btn-prev"].addEventListener("click", function () { go(-1); });
  el["btn-next"].addEventListener("click", function () { go(1); });
  el["btn-submit"].addEventListener("click", askSubmit);
  el["btn-cancel-submit"].addEventListener("click", function () { el["confirm"].hidden = true; });
  el["btn-confirm-submit"].addEventListener("click", doSubmit);

  el["btn-review-all"].addEventListener("click", function () { renderReview(); show("screen-review"); });
  el["btn-back-result"].addEventListener("click", function () { show("screen-result"); });
  el["btn-back-result-2"].addEventListener("click", function () { show("screen-result"); });

  el["btn-restart"].addEventListener("click", function () {
    var name = state ? state.name : "";
    var spec = state ? state.spec : null;
    clear();
    state = null;
    questions = [];
    el["student-name"].value = name || "";
    Array.prototype.forEach.call(document.querySelectorAll('input[name="spec"]'), function (r) {
      r.checked = spec ? r.value === spec : false;
    });
    el["resume-box"].hidden = true;
    show("screen-start");
  });

  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && !el["confirm"].hidden) el["confirm"].hidden = true;
  });

  fetch("questions.json", { cache: "no-cache" })
    .then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    })
    .then(function (json) {
      data = json;
      if (!data || !data.general || !data.specializations) throw new Error("bad data");
      initStart();
    })
    .catch(function () {
      el["load-error"].hidden = false;
    });
})();
