/* Muse Ember 1.1 — the 1M seam. Plain JS; GSAP (Context7 /websites/gsap) enhances only. */
(function () {
  "use strict";
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SVGNS = "http://www.w3.org/2000/svg";

  /* ── Depth rail: report where the descent has reached ──── */
  var depthLinks = $$("[data-depth-link]");
  var depthReadout = $("#depth-readout");
  function setDepth(name) {
    depthLinks.forEach(function (a) {
      var active = a.getAttribute("data-depth-link") === name;
      a.classList.toggle("is-active", active);
      if (active) { a.setAttribute("aria-current", "true"); } else { a.removeAttribute("aria-current"); }
    });
    if (depthReadout) { depthReadout.textContent = name; }
  }
  if ("IntersectionObserver" in window) {
    var depthObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { setDepth(e.target.getAttribute("data-depth")); } });
    }, { rootMargin: "-38% 0px -55% 0px" });
    $$("[data-depth]").forEach(function (s) { depthObs.observe(s); });
  }
  setDepth("surface");

  /* ── Ember canvas: sparse links, like sparse attention ─── */
  var canvas = $("#ember-canvas");
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext("2d");
    var W = 0, H = 0, DPR = 1, particles = [], rafId = null, running = false;
    var mouse = { x: -9999, y: -9999 };
    var EMBER_TONES = ["255,90,38", "255,140,80", "255,177,153", "216,198,178"];
    function rand(min, max) { return min + Math.random() * (max - min); }
    function makeParticle(seedBottom) {
      return {
        x: rand(0, W), y: seedBottom ? rand(0, H) : H + 10,
        r: rand(0.8, 2.6), speed: rand(0.22, 0.85),
        phase: rand(0, Math.PI * 2), freq: rand(0.4, 1.1),
        amp: rand(0.08, 0.45), tone: EMBER_TONES[Math.floor(rand(0, EMBER_TONES.length))],
        vx: 0
      };
    }
    function resize() {
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth; H = canvas.clientHeight;
      if (!W || !H) { return; }
      canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      var count = Math.max(36, Math.min(92, Math.floor(W / 15)));
      while (particles.length < count) { particles.push(makeParticle(true)); }
      particles.length = count;
      if (reducedMotion) { drawFrame(0); }
    }
    function drawFrame(t) {
      ctx.clearRect(0, 0, W, H);
      var i, j, p, q;
      /* nearest-three sparse links */
      var seen = {};
      for (i = 0; i < particles.length; i++) {
        p = particles[i];
        var near = [];
        for (j = 0; j < particles.length; j++) {
          if (j === i) { continue; }
          q = particles[j];
          var dx = p.x - q.x, dy = p.y - q.y, d2 = dx * dx + dy * dy;
          if (d2 < 16900) { near.push([d2, j]); }
        }
        near.sort(function (a, b) { return a[0] - b[0]; });
        for (var k = 0; k < Math.min(3, near.length); k++) {
          var a = Math.min(i, near[k][1]), b = Math.max(i, near[k][1]);
          var key = a + "-" + b;
          if (seen[key]) { continue; }
          seen[key] = 1;
          var d = Math.sqrt(near[k][0]);
          ctx.strokeStyle = "rgba(255,150,90," + ((1 - d / 130) * 0.16).toFixed(3) + ")";
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(particles[near[k][1]].x, particles[near[k][1]].y); ctx.stroke();
        }
      }
      /* sparks */
      for (i = 0; i < particles.length; i++) {
        p = particles[i];
        var tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.001 + p.phase));
        ctx.fillStyle = "rgba(" + p.tone + "," + (0.75 * tw).toFixed(3) + ")";
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      /* pointer links */
      if (mouse.x > -999) {
        var nearMouse = [];
        for (j = 0; j < particles.length; j++) {
          q = particles[j];
          var mdx = mouse.x - q.x, mdy = mouse.y - q.y, md2 = mdx * mdx + mdy * mdy;
          if (md2 < 32400) { nearMouse.push([md2, j]); }
        }
        nearMouse.sort(function (a, b) { return a[0] - b[0]; });
        nearMouse.slice(0, 4).forEach(function (pair) {
          var n = particles[pair[1]];
          ctx.strokeStyle = "rgba(255,177,153,.28)";
          ctx.beginPath(); ctx.moveTo(mouse.x, mouse.y); ctx.lineTo(n.x, n.y); ctx.stroke();
        });
      }
    }
    function step(t) {
      if (!running) { rafId = null; return; }
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.y -= p.speed;
        p.x += Math.sin(t * 0.001 * p.freq + p.phase) * p.amp + p.vx;
        p.vx *= 0.92;
        var dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 12100 && d2 > 0.01) { var d = Math.sqrt(d2); p.vx += (dx / d) * 0.06; p.y += (dy / d) * 0.03; }
        if (p.y < -12) { particles[i] = makeParticle(false); }
        if (p.x < -12) { p.x = W + 10; } else if (p.x > W + 12) { p.x = -10; }
      }
      drawFrame(t);
      rafId = window.requestAnimationFrame(step);
    }
    function start() { if (!running && !reducedMotion) { running = true; rafId = window.requestAnimationFrame(step); } }
    function stop() { running = false; if (rafId) { window.cancelAnimationFrame(rafId); rafId = null; } }
    var resizeTimer = null;
    window.addEventListener("resize", function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 120);
    });
    var hero = $(".hero");
    if (hero) {
      hero.addEventListener("pointermove", function (e) {
        var rect = canvas.getBoundingClientRect();
        mouse.x = e.clientX - rect.left; mouse.y = e.clientY - rect.top;
      });
      hero.addEventListener("pointerleave", function () { mouse.x = -9999; mouse.y = -9999; });
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { stop(); } else if (heroInView) { start(); }
    });
    var heroInView = true;
    if ("IntersectionObserver" in window && hero) {
      new IntersectionObserver(function (entries) {
        heroInView = entries[0].isIntersecting;
        if (heroInView && !document.hidden) { start(); } else { stop(); }
      }, { threshold: 0.02 }).observe(hero);
    } else { start(); }
    resize(); start();
  }

  /* ── Swarm: one planner, sixteen workers ────────────────── */
  var workersGroup = $("#swarm-workers");
  var workerNodes = [];
  if (workersGroup) {
    for (var wi = 0; wi < 16; wi++) {
      var row = Math.floor(wi / 8), col = wi % 8;
      var cx = 56 + col * 64, cy = row === 0 ? 196 : 262;
      var c = document.createElementNS(SVGNS, "circle");
      c.setAttribute("cx", cx); c.setAttribute("cy", cy); c.setAttribute("r", 17);
      c.setAttribute("class", "worker-node is-lit");
      workersGroup.appendChild(c); workerNodes.push(c);
      var dot = document.createElementNS(SVGNS, "circle");
      dot.setAttribute("cx", cx); dot.setAttribute("cy", cy); dot.setAttribute("r", 3.5);
      dot.setAttribute("fill", "rgba(18,13,11,.0)");
      dot.setAttribute("class", "worker-dot");
      workersGroup.appendChild(dot);
    }
  }
  var TASKS = [
    { title: "One agent, sixteen lexers, no planner in the loop",
      body: "A single Muse Ember 1.1 agent ported 16 Pygments lexers from Python to Rust on its own — building its own Rust lexing engine, checker and benchmark — and passed all 62 held-out files. Against the 1.0 recipe it used 59% fewer input tokens and cost 96% less at list price: $0.24 against $5.78." },
    { title: "Sixteen copies, one photo library",
      body: "In Muse Code, one prompt: Ember 1.1 picks the albums from a sample, writes and tests the pipeline, then coordinates sixteen copies of itself to caption, rename and sort a 10,000-photo collection — at 75% lower cost, with no larger model in the loop." },
    { title: "Long documents, fields pulled out clean",
      body: "Ember 1.1 reads long documents and picks out fine visual detail more accurately than 1.0 — extracting an invoice number and total, or returning a short summary the application uses to route the next step. Structured output keeps the shape guaranteed." },
    { title: "The ticket your router sees first",
      body: "Bounded work that repeats many times is Ember's home ground: classify the ticket, drive the tool call, hand the result back. Meta's own first-call example asks for exactly that — billing, bug or feature request, with a one-sentence reason — and the code is further down this page." }
  ];
  var taskTitle = $("#task-title"), taskBody = $("#task-body");
  $$(".task-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var idx = parseInt(btn.getAttribute("data-task"), 10);
      $$(".task-btn").forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
      if (taskTitle) { taskTitle.textContent = TASKS[idx].title; }
      if (taskBody) { taskBody.textContent = TASKS[idx].body; }
      workerNodes.forEach(function (n, ni) { n.classList.toggle("is-focused", ni === idx * 4); });
    });
  });
  workerNodes.forEach(function (n, ni) { n.classList.toggle("is-focused", ni === 0); });
  var workersRange = $("#workers-range"), workersOutput = $("#workers-output"), workersLabel = $("#swarm-count-label");
  function paintWorkers(n) {
    workerNodes.forEach(function (node, i) { node.classList.toggle("is-lit", i < n); });
    if (workersOutput) { workersOutput.textContent = n; }
    if (workersLabel) { workersLabel.textContent = n + (n === 1 ? " Ember worker lit" : " Ember workers lit"); }
  }
  if (workersRange) { workersRange.addEventListener("input", function () { paintWorkers(parseInt(workersRange.value, 10)); }); }
  paintWorkers(16);

  /* ── Cost instrument ────────────────────────────────────── */
  var STEPS = [
    { k: 32,   label: "32K",  p10: 1.0,  p11: 0.8, d10: 1.0,  d11: 0.8 },
    { k: 48,   label: "48K",  p10: 1.2,  p11: 0.9, d10: 1.2,  d11: 0.8 },
    { k: 64,   label: "64K",  p10: 1.3,  p11: 0.9, d10: 1.3,  d11: 0.8 },
    { k: 128,  label: "128K", p10: 2.1,  p11: 0.9, d10: 2.2,  d11: 0.9 },
    { k: 256,  label: "256K", p10: 3.5,  p11: 1.0, d10: 3.8,  d11: 1.2 },
    { k: 512,  label: "512K", p10: 6.6,  p11: 1.2, d10: 6.9,  d11: 2.2 },
    { k: 1024, label: "1M",   p10: 11.9, p11: 1.9, d10: 13.1, d11: 3.5 }
  ];
  var CH = { w: 680, h: 380, padL: 54, padR: 30, padT: 26, padB: 54, ymax: 14 };
  CH.plotW = CH.w - CH.padL - CH.padR; CH.plotH = CH.h - CH.padT - CH.padB;
  function xFor(k) { return CH.padL + (Math.log(k / 32) / Math.log(32)) * CH.plotW; }
  function yFor(v) { return CH.padT + CH.plotH - (v / CH.ymax) * CH.plotH; }
  var mode = "prefill", stepIdx = 6;
  var gridG = $("#cost-grid"), labelsG = $("#cost-labels");
  var line11 = $("#line-11"), line10 = $("#line-10");
  var marker11 = $("#marker-11"), marker10 = $("#marker-10");
  function svgEl(tag, attrs, parent) {
    var el = document.createElementNS(SVGNS, tag);
    for (var k in attrs) { el.setAttribute(k, attrs[k]); }
    if (parent) { parent.appendChild(el); }
    return el;
  }
  var dyn11 = null, dyn10 = null;
  if (gridG && labelsG) {
    [0, 4, 8, 12].forEach(function (v) {
      svgEl("line", { x1: CH.padL, x2: CH.w - CH.padR, y1: yFor(v), y2: yFor(v), "class": v === 0 ? "grid-line grid-line-baseline" : "grid-line" }, gridG);
      var t = svgEl("text", { x: CH.padL - 12, y: yFor(v) + 4, "text-anchor": "end", "class": "axis-label" }, gridG);
      t.textContent = v + "×";
    });
    STEPS.forEach(function (s) {
      var t = svgEl("text", { x: xFor(s.k), y: CH.h - 18, "text-anchor": "middle", "class": "axis-label" }, gridG);
      t.textContent = s.label;
    });
    var axisNote = svgEl("text", { x: CH.padL, y: 16, "class": "axis-label" }, gridG);
    axisNote.textContent = "context grows →";
    dyn11 = svgEl("text", { "class": "point-label point-value-11" }, labelsG);
    dyn10 = svgEl("text", { "class": "point-label point-value-10" }, labelsG);
  }
  function pathFor(key) {
    return STEPS.map(function (s, i) { return (i === 0 ? "M" : "L") + xFor(s.k).toFixed(1) + " " + yFor(s[key]).toFixed(1); }).join(" ");
  }
  function fmt(v) { return (Math.round(v * 10) / 10).toFixed(1); }
  var readoutCtx = $("#readout-context"), readout11 = $("#readout-11"), readout10 = $("#readout-10");
  var readoutVerdict = $("#readout-verdict");
  var depthRange = $("#depth-range");
  var stepSpans = $$(".depth-steps span");
  function renderInstrument() {
    if (!line11) { return; }
    var k11 = mode === "prefill" ? "p11" : "d11";
    var k10 = mode === "prefill" ? "p10" : "d10";
    line11.setAttribute("d", pathFor(k11));
    line10.setAttribute("d", pathFor(k10));
    var s = STEPS[stepIdx], mx = xFor(s.k);
    marker11.setAttribute("cx", mx); marker11.setAttribute("cy", yFor(s[k11]));
    marker10.setAttribute("cx", mx); marker10.setAttribute("cy", yFor(s[k10]));
    var atRight = mx > CH.w - 150;
    if (dyn11) {
      dyn11.textContent = "1.1 · " + fmt(s[k11]) + "×";
      dyn11.setAttribute("x", atRight ? mx - 14 : mx + 14);
      dyn11.setAttribute("y", yFor(s[k11]) - 12);
      dyn11.setAttribute("text-anchor", atRight ? "end" : "start");
    }
    if (dyn10) {
      dyn10.textContent = "1.0 · " + fmt(s[k10]) + "×";
      dyn10.setAttribute("x", atRight ? mx - 14 : mx + 14);
      dyn10.setAttribute("y", yFor(s[k10]) - 12);
      dyn10.setAttribute("text-anchor", atRight ? "end" : "start");
    }
    if (readoutCtx) { readoutCtx.textContent = s.label; }
    if (readout11) { readout11.textContent = fmt(s[k11]); }
    if (readout10) { readout10.textContent = fmt(s[k10]); }
    var m11 = $("#readout-mode-11"), m10 = $("#readout-mode-10");
    if (m11) { m11.textContent = mode; }
    if (m10) { m10.textContent = mode; }
    if (readoutVerdict) {
      var ratio = s[k10] / s[k11];
      readoutVerdict.textContent = ratio < 1.4
        ? "At " + s.label + " tokens the two sit close — the toll is still small."
        : "At " + s.label + " tokens, 1.0 costs " + fmt(ratio) + "× more per token than 1.1.";
    }
    stepSpans.forEach(function (sp, i) { sp.classList.toggle("is-active", i === stepIdx); });
    if (depthRange && parseInt(depthRange.value, 10) !== stepIdx) { depthRange.value = stepIdx; }
  }
  if (depthRange) {
    depthRange.addEventListener("input", function () {
      stepIdx = parseInt(depthRange.value, 10); renderInstrument();
    });
  }
  var modeP = $("#mode-prefill"), modeD = $("#mode-decode");
  function setMode(m) {
    mode = m;
    if (modeP) { modeP.setAttribute("aria-pressed", m === "prefill" ? "true" : "false"); }
    if (modeD) { modeD.setAttribute("aria-pressed", m === "decode" ? "true" : "false"); }
    [line11, line10].forEach(function (l) { if (l) { l.style.strokeDasharray = ""; l.style.strokeDashoffset = ""; } });
    renderInstrument();
  }
  if (modeP) { modeP.addEventListener("click", function () { setMode("prefill"); }); }
  if (modeD) { modeD.addEventListener("click", function () { setMode("decode"); }); }
  renderInstrument();

  /* GSAP enhancement (Context7: registerPlugin + ScrollTrigger once-play draw) */
  if (window.gsap && window.ScrollTrigger && !reducedMotion) {
    try {
      window.gsap.registerPlugin(window.ScrollTrigger);
      window.gsap.from(".hero-word", { yPercent: 16, autoAlpha: 0, duration: 0.95, ease: "power3.out", stagger: 0.12 });
      window.gsap.from(".hero-lead, .hero-actions, .hero-hint, .instrument-tag", { autoAlpha: 0, duration: 0.8, ease: "power2.out", delay: 0.35, stagger: 0.08 });
      [line10, line11].forEach(function (path, i) {
        if (!path || !path.getTotalLength) { return; }
        var len = path.getTotalLength();
        path.style.strokeDasharray = len;
        path.style.strokeDashoffset = len;
        window.gsap.to(path, {
          strokeDashoffset: 0, duration: 1.5, delay: i * 0.18, ease: "power2.out",
          scrollTrigger: { trigger: "#descent", start: "top 62%", once: true },
          onComplete: function () { path.style.strokeDasharray = ""; path.style.strokeDashoffset = ""; }
        });
      });
    } catch (err) { /* enhancement only — the page already works without it */ }
  }

  /* ── Benchmarks ─────────────────────────────────────────── */
  var MODELS = [
    { name: "Ember 1.1", short: "Ember 1.1", cls: "fill-accent" },
    { name: "Ember 1.0", short: "Ember 1.0", cls: "fill-compare" },
    { name: "Claude Haiku 5.5", short: "Haiku 5.5", cls: "fill-other" },
    { name: "GPT-6 Luna", short: "GPT-6 Luna", cls: "fill-other-dim" }
  ];
  var BENCH = {
    agents: [
      { name: "AutomationBench-AA", values: [42.2, 37.8, 13.9, 20.2] },
      { name: "Agents' Last Exam", values: [66.4, 61.6, 57.0, 57.1] },
      { name: "Personal Superintelligence Index", values: [50.6, 46.7, 36.1, 37.8] }
    ],
    coding: [
      { name: "Terminal-Bench 4.1-AA", values: [54.0, 41.9, 33.3, 12.6] },
      { name: "Coding Agent Index-AA", values: [46, 40, 30, 26] },
      { name: "FrontierCode 2.0.1-AA", values: [29.7, 27.0, 34.9, 25.2] },
      { name: "Arena-3D (Elo)", values: [1690, 1577, 1630, 1586] }
    ],
    multimodal: [
      { name: "GDP.pdf-AA", values: [27.4, 22.8, 20.8, 22.8] },
      { name: "OSWorld 2.1 — partial credit", values: [75.7, 69.5, 68.9, 50.5] }
    ],
    general: [
      { name: "Artificial Analysis Index", values: [41, 36, 37, 28] },
      { name: "Vals Index", values: [61.7, 58.1, 57.0, 50.3] }
    ]
  };
  function fmtScore(v) {
    return v >= 1000 ? Math.round(v).toLocaleString("en-US") : (Math.round(v * 10) / 10).toString();
  }
  var benchRows = $("#bench-rows");
  function renderBench(family) {
    if (!benchRows) { return; }
    benchRows.innerHTML = "";
    BENCH[family].forEach(function (row) {
      var max = Math.max.apply(null, row.values);
      var bestIdx = row.values.indexOf(max);
      var wrap = document.createElement("div");
      wrap.className = "bench-row";
      var head = document.createElement("div");
      head.className = "bench-row-head";
      var h = document.createElement("h3"); h.textContent = row.name;
      var best = document.createElement("p");
      best.className = "bench-best";
      best.textContent = "best: " + MODELS[bestIdx].name;
      head.appendChild(h); head.appendChild(best); wrap.appendChild(head);
      var bars = document.createElement("div"); bars.className = "bench-bars";
      row.values.forEach(function (v, i) {
        var line = document.createElement("div"); line.className = "bench-bar-line";
        var nm = document.createElement("span"); nm.className = "bench-bar-name"; nm.textContent = MODELS[i].short;
        var track = document.createElement("span"); track.className = "bench-bar-track";
        var fill = document.createElement("i");
        fill.className = "bench-bar-fill " + MODELS[i].cls;
        fill.setAttribute("data-w", (v / max * 100).toFixed(1));
        track.appendChild(fill);
        var val = document.createElement("span");
        val.className = "bench-bar-value" + (i === bestIdx ? " is-best-value" : "");
        val.textContent = fmtScore(v);
        line.appendChild(nm); line.appendChild(track); line.appendChild(val);
        bars.appendChild(line);
      });
      wrap.appendChild(bars);
      benchRows.appendChild(wrap);
    });
    window.requestAnimationFrame(function () {
      $$(".bench-bar-fill", benchRows).forEach(function (f) { f.style.width = f.getAttribute("data-w") + "%"; });
    });
  }
  $$(".bench-tab").forEach(function (tab) {
    tab.addEventListener("click", function () {
      $$(".bench-tab").forEach(function (t) { t.setAttribute("aria-pressed", t === tab ? "true" : "false"); });
      renderBench(tab.getAttribute("data-family"));
    });
  });
  renderBench("agents");

  /* ── Copy the first call ────────────────────────────────── */
  var copyBtn = $("#copy-btn"), copyFeedback = $("#copy-feedback"), snippet = $("#api-snippet");
  if (copyBtn && snippet) {
    copyBtn.addEventListener("click", function () {
      var text = snippet.textContent;
      function done(ok) {
        if (copyFeedback) { copyFeedback.textContent = ok ? "Copied — set MODEL_API_KEY and run it." : "Copy failed here; the command is above, select it manually."; }
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
      } else {
        var ta = document.createElement("textarea");
        ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        var ok = false;
        try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
        document.body.removeChild(ta); done(ok);
      }
    });
  }
})();
