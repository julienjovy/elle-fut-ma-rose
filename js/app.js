(function () {
  "use strict";

  var data = window.ELLE_FUT_MA_ROSE;
  var scenes = data && data.scenes ? data.scenes : [];
  var stage = document.getElementById("stage");
  var sceneEl = document.getElementById("scene");
  var hintEl = document.getElementById("continueHint");
  var poemEl = document.getElementById("poem");
  var closingEl = document.getElementById("closing");
  var restartBtn = document.getElementById("restartBtn");
  var progressEl = document.querySelector(".progress");
  var progressBar = document.querySelector(".progress__bar");

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var state = {
    phase: "narrative",
    index: 0,
    animating: false,
    waiting: false,
    locked: false,
    skipRequested: false,
    timer: null,
    poemReady: false,
    closingTimer: null,
  };

  var pointer = {
    id: null,
    x: 0,
    y: 0,
    t: 0,
    swiped: false,
  };

  var lastPointerAdvanceAt = 0;
  var wheelLockUntil = 0;
  var stanzaObserver = null;
  var poemEndHandler = null;

  function setProgress(step) {
    var value = Math.max(1, Math.min(10, step));
    progressBar.style.width = value * 10 + "%";
    progressEl.setAttribute("aria-valuenow", String(value));
  }

  function hideHint() {
    hintEl.hidden = true;
  }

  function showHint() {
    hintEl.hidden = false;
  }

  function clearTimer() {
    if (state.timer) {
      window.clearTimeout(state.timer);
      state.timer = null;
    }
  }

  function lockBriefly(ms) {
    state.locked = true;
    window.setTimeout(function () {
      state.locked = false;
    }, ms);
  }

  function sceneFits() {
    return sceneEl.scrollHeight <= sceneEl.clientHeight + 4;
  }

  function sceneAtBottom() {
    return sceneEl.scrollTop + sceneEl.clientHeight >= sceneEl.scrollHeight - 6;
  }

  function buildScene(paragraphs) {
    sceneEl.innerHTML = "";
    sceneEl.removeAttribute("aria-label");
    paragraphs.forEach(function (paragraph) {
      var p = document.createElement("p");
      var lines = paragraph.split("\n");
      lines.forEach(function (line, lineIndex) {
        var lineEl = document.createElement("span");
        lineEl.className = "line";
        Array.from(line).forEach(function (character) {
          var span = document.createElement("span");
          span.className = "char";
          span.textContent = character;
          lineEl.appendChild(span);
        });
        p.appendChild(lineEl);
      });
      sceneEl.appendChild(p);
    });
  }

  function revealAllChars() {
    var chars = sceneEl.querySelectorAll(".char");
    for (var i = 0; i < chars.length; i += 1) {
      chars[i].classList.add("is-on");
    }
  }

  function finishAnimation() {
    clearTimer();
    revealAllChars();
    state.animating = false;
    state.waiting = true;
    state.skipRequested = false;
    sceneEl.setAttribute(
      "aria-label",
      scenes[state.index].join(" ").replace(/\n/g, " ")
    );
    showHint();
    lockBriefly(380);
  }

  function delayFor(character) {
    if (reduceMotion) return 0;
    if (character === "." || character === "!" || character === "?") return 170;
    if (character === "," || character === ";" || character === ":") return 70;
    if (character === " ") return 16;
    return 28;
  }

  function animateScene() {
    var chars = Array.prototype.slice.call(sceneEl.querySelectorAll(".char"));
    var i = 0;
    state.animating = true;
    state.waiting = false;
    state.skipRequested = false;
    hideHint();

    if (reduceMotion || chars.length === 0) {
      finishAnimation();
      return;
    }

    function step() {
      if (state.skipRequested) {
        finishAnimation();
        return;
      }
      if (i >= chars.length) {
        finishAnimation();
        return;
      }
      var current = chars[i];
      current.classList.add("is-on");
      var wait = delayFor(current.textContent);
      if (current.nextSibling === null && current.parentNode.nextSibling) {
        wait += 90;
      }
      i += 1;
      state.timer = window.setTimeout(step, wait);
    }

    state.timer = window.setTimeout(step, 180);
  }

  function showScene(index) {
    state.index = index;
    state.phase = "narrative";
    setProgress(index + 1);
    buildScene(scenes[index]);
    sceneEl.classList.remove("is-leaving", "is-ready");
    sceneEl.classList.add("is-entering");
    sceneEl.scrollTop = 0;
    window.requestAnimationFrame(function () {
      sceneEl.classList.remove("is-entering");
      sceneEl.classList.add("is-ready");
      animateScene();
    });
  }

  function goToNextScene() {
    if (state.phase !== "narrative" || !state.waiting || state.locked) return;
    hideHint();
    state.waiting = false;
    lockBriefly(700);

    if (state.index >= scenes.length - 1) {
      startPoemReveal();
      return;
    }

    sceneEl.classList.remove("is-ready");
    sceneEl.classList.add("is-leaving");
    window.setTimeout(
      function () {
        showScene(state.index + 1);
      },
      reduceMotion ? 0 : 520
    );
  }

  function handleAdvanceIntent() {
    if (state.locked) return;
    if (state.phase === "poem-intro") return;

    if (state.phase === "narrative") {
      if (state.animating) {
        state.skipRequested = true;
        finishAnimation();
        return;
      }
      if (state.waiting) {
        goToNextScene();
      }
    }
  }

  function startPoemReveal() {
    state.phase = "poem-intro";
    state.waiting = false;
    hideHint();
    document.body.classList.remove("is-narrative");
    document.body.classList.add("is-transitioning");

    sceneEl.classList.remove("is-ready");
    sceneEl.classList.add("is-leaving");

    window.setTimeout(
      function () {
        stage.hidden = true;
        poemEl.hidden = false;
        document.body.classList.remove("is-transitioning");
        document.body.classList.add("is-poem");
        window.scrollTo(0, 0);
        poemEl.classList.add("is-revealed");
        observeStanzas();
        state.phase = "poem";
        state.poemReady = true;
        if (reduceMotion) {
          revealAllStanzas();
        }
      },
      reduceMotion ? 0 : 900
    );
  }

  function revealAllStanzas() {
    var stanzas = poemEl.querySelectorAll("[data-stanza]");
    for (var i = 0; i < stanzas.length; i += 1) {
      stanzas[i].classList.add("is-visible");
    }
  }

  function observeStanzas() {
    var stanzas = poemEl.querySelectorAll("[data-stanza]");
    if (!("IntersectionObserver" in window) || reduceMotion) {
      revealAllStanzas();
      watchPoemEnd();
      return;
    }

    if (stanzaObserver) stanzaObserver.disconnect();

    stanzaObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            stanzaObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.28, rootMargin: "0px 0px -8% 0px" }
    );

    stanzas.forEach(function (stanza) {
      stanzaObserver.observe(stanza);
    });

    watchPoemEnd();
  }

  function watchPoemEnd() {
    var last = poemEl.querySelector(".stanza--last");
    if (!last) return;

    function maybeClose() {
      if (state.phase !== "poem" || closingEl.hidden === false) return;
      var rect = last.getBoundingClientRect();
      var visible = rect.top < window.innerHeight * 0.82 && rect.bottom > 80;
      if (!visible) return;
      if (state.closingTimer) return;
      state.closingTimer = window.setTimeout(function () {
        closingEl.hidden = false;
        window.requestAnimationFrame(function () {
          closingEl.classList.add("is-visible");
          closingEl.scrollIntoView({
            behavior: reduceMotion ? "auto" : "smooth",
            block: "center",
          });
        });
        state.phase = "closing";
      }, 3200);
    }

    if (poemEndHandler) {
      window.removeEventListener("scroll", poemEndHandler);
    }
    poemEndHandler = maybeClose;
    window.addEventListener("scroll", poemEndHandler, { passive: true });
    window.setTimeout(maybeClose, reduceMotion ? 200 : 1600);
  }

  function restart() {
    if (state.closingTimer) {
      window.clearTimeout(state.closingTimer);
      state.closingTimer = null;
    }
    if (stanzaObserver) {
      stanzaObserver.disconnect();
      stanzaObserver = null;
    }
    if (poemEndHandler) {
      window.removeEventListener("scroll", poemEndHandler);
      poemEndHandler = null;
    }
    clearTimer();
    document.body.classList.remove("is-poem", "is-transitioning");
    document.body.classList.add("is-narrative");
    poemEl.hidden = true;
    poemEl.classList.remove("is-revealed");
    closingEl.hidden = true;
    closingEl.classList.remove("is-visible");
    stage.hidden = false;
    revealAllStanzasReset();
    window.scrollTo(0, 0);
    state.phase = "narrative";
    state.poemReady = false;
    showScene(0);
    stage.focus({ preventScroll: true });
  }

  function revealAllStanzasReset() {
    var stanzas = poemEl.querySelectorAll("[data-stanza]");
    for (var i = 0; i < stanzas.length; i += 1) {
      stanzas[i].classList.remove("is-visible");
    }
  }

  function onKeyDown(event) {
    if (event.key === "Tab") return;
    var key = event.key;
    if (key !== "Enter" && key !== " " && key !== "ArrowDown" && key !== "PageDown") {
      return;
    }
    if (state.phase === "poem" || state.phase === "closing") return;
    event.preventDefault();
    handleAdvanceIntent();
  }

  function onWheel(event) {
    if (state.phase !== "narrative") return;
    if (event.deltaY <= 8) return;

    if (!sceneFits() && !sceneAtBottom()) {
      return;
    }

    var now = Date.now();
    if (now < wheelLockUntil) return;
    wheelLockUntil = now + 650;
    handleAdvanceIntent();
  }

  function onPointerDown(event) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pointer.id = event.pointerId;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.t = Date.now();
    pointer.swiped = false;
  }

  function onPointerUp(event) {
    if (pointer.id !== event.pointerId) return;
    var dx = event.clientX - pointer.x;
    var dy = event.clientY - pointer.y;
    var dt = Date.now() - pointer.t;
    pointer.id = null;

    if (state.phase !== "narrative") return;
    if (event.target.closest && event.target.closest("button, a")) return;

    var absX = Math.abs(dx);
    var absY = Math.abs(dy);

    if (absY > 42 && absY > absX && dt < 700) {
      pointer.swiped = true;
      lastPointerAdvanceAt = Date.now();
      if (dy < 0) {
        if (!sceneFits() && !sceneAtBottom() && sceneEl.contains(event.target)) {
          return;
        }
        handleAdvanceIntent();
      }
      return;
    }

    if (absX < 14 && absY < 14) {
      lastPointerAdvanceAt = Date.now();
      handleAdvanceIntent();
    }
  }

  function onClick(event) {
    if (Date.now() - lastPointerAdvanceAt < 500) {
      event.preventDefault();
    }
  }

  function onSceneScroll() {
    if (state.phase !== "narrative" || !state.waiting) return;
    if (!sceneFits() && sceneAtBottom()) {
      showHint();
    }
  }

  restartBtn.addEventListener("click", function (event) {
    event.stopPropagation();
    restart();
  });

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("wheel", onWheel, { passive: true });
  window.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("click", onClick);
  sceneEl.addEventListener("scroll", onSceneScroll, { passive: true });

  if (!scenes.length) {
    sceneEl.textContent = "Le texte n'a pas pu être chargé.";
    return;
  }

  stage.focus({ preventScroll: true });
  showScene(0);
})();
