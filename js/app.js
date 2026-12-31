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
  var progressEl = document.getElementById("progress");
  var progressBar = document.querySelector(".progress__bar");
  var themeSong = document.getElementById("themeSong");
  var soundToggle = document.getElementById("soundToggle");
  var songChoice = document.getElementById("songChoice");
  var songConfirm = document.getElementById("songConfirm");
  var songConfirmTitle = document.getElementById("songConfirmTitle");
  var songConfirmYes = document.getElementById("songConfirmYes");
  var songConfirmNo = document.getElementById("songConfirmNo");

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var state = {
    phase: "choice",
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
  var sound = {
    muted: false,
    started: false,
    chosen: false,
    previewing: false,
    previewSrc: "",
    previewTitle: "",
    targetVolume: 0.34,
    fadeTimer: null,
  };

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
    document.body.classList.remove("is-poem", "is-transitioning", "is-narrative");
    document.body.classList.add("is-choice");
    poemEl.hidden = true;
    poemEl.classList.remove("is-revealed");
    closingEl.hidden = true;
    closingEl.classList.remove("is-visible");
    stage.hidden = true;
    progressEl.hidden = true;
    if (soundToggle) soundToggle.hidden = true;
    if (songChoice) songChoice.hidden = false;
    revealAllStanzasReset();
    window.scrollTo(0, 0);
    state.phase = "choice";
    state.poemReady = false;
    stopPreview(true);
    sound.chosen = false;
    sound.started = false;
  }

  function setPreviewingOption(src) {
    if (!songChoice) return;
    var options = songChoice.querySelectorAll("[data-song]");
    for (var i = 0; i < options.length; i += 1) {
      options[i].classList.toggle(
        "is-previewing",
        options[i].getAttribute("data-song") === src
      );
    }
  }

  function stopPreview(resetAudio) {
    sound.previewing = false;
    sound.previewSrc = "";
    sound.previewTitle = "";
    setPreviewingOption("");
    if (songConfirm) songConfirm.hidden = true;
    if (!themeSong) return;
    clearFade();
    themeSong.pause();
    themeSong.loop = true;
    themeSong.volume = 0;
    if (resetAudio) {
      themeSong.removeAttribute("src");
      themeSong.load();
    }
  }

  function previewSong(songSrc, songTitle) {
    if (!songSrc || !themeSong) return;
    sound.previewing = true;
    sound.previewSrc = songSrc;
    sound.previewTitle = songTitle || "";
    sound.muted = false;
    sound.started = false;
    themeSong.src = songSrc;
    themeSong.loop = false;
    themeSong.volume = 0;
    setPreviewingOption(songSrc);
    if (songConfirmTitle) songConfirmTitle.textContent = songTitle || "";
    if (songConfirm) songConfirm.hidden = false;
    var playAttempt = themeSong.play();
    if (playAttempt && playAttempt.then) {
      playAttempt
        .then(function () {
          fadeVolume(sound.targetVolume);
        })
        .catch(function () {
          sound.previewing = false;
        });
    } else {
      fadeVolume(sound.targetVolume);
    }
    if (songConfirmYes) songConfirmYes.focus({ preventScroll: true });
  }

  function beginExperience(songSrc) {
    if (!songSrc || !themeSong) return;
    sound.chosen = true;
    sound.previewing = false;
    sound.muted = false;
    sound.started = false;
    themeSong.src = songSrc;
    themeSong.loop = true;
    themeSong.currentTime = 0;
    themeSong.volume = 0;
    if (songConfirm) songConfirm.hidden = true;
    setPreviewingOption("");
    if (songChoice) songChoice.hidden = true;
    stage.hidden = false;
    progressEl.hidden = false;
    if (soundToggle) {
      soundToggle.hidden = false;
      setSoundButton();
    }
    document.body.classList.remove("is-choice");
    document.body.classList.add("is-narrative");
    state.phase = "narrative";
    startSong();
    showScene(0);
    stage.focus({ preventScroll: true });
  }

  function revealAllStanzasReset() {
    var stanzas = poemEl.querySelectorAll("[data-stanza]");
    for (var i = 0; i < stanzas.length; i += 1) {
      stanzas[i].classList.remove("is-visible");
    }
  }

  function setSoundButton() {
    if (!soundToggle) return;
    soundToggle.setAttribute("aria-pressed", sound.muted ? "true" : "false");
    soundToggle.setAttribute(
      "aria-label",
      sound.muted ? "Remettre la musique" : "Couper la musique"
    );
  }

  function clearFade() {
    if (sound.fadeTimer) {
      window.clearInterval(sound.fadeTimer);
      sound.fadeTimer = null;
    }
  }

  function fadeVolume(to, done) {
    if (!themeSong) return;
    clearFade();
    var from = themeSong.volume;
    var steps = reduceMotion ? 1 : 16;
    var step = 0;
    sound.fadeTimer = window.setInterval(function () {
      step += 1;
      var next = from + (to - from) * (step / steps);
      themeSong.volume = Math.max(0, Math.min(1, next));
      if (step >= steps) {
        clearFade();
        themeSong.volume = to;
        if (done) done();
      }
    }, 40);
  }

  function startSong() {
    if (!themeSong || sound.muted || !sound.chosen) return;
    if (sound.started && !themeSong.paused && themeSong.volume >= sound.targetVolume - 0.01) {
      return;
    }
    themeSong.loop = true;
    var playAttempt = themeSong.play();
    if (playAttempt && playAttempt.then) {
      playAttempt
        .then(function () {
          sound.started = true;
          fadeVolume(sound.targetVolume);
        })
        .catch(function () {
          sound.started = false;
        });
    } else {
      sound.started = true;
      fadeVolume(sound.targetVolume);
    }
  }

  function pauseSong() {
    if (!themeSong) return;
    fadeVolume(0, function () {
      themeSong.pause();
    });
  }

  function toggleSound(event) {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    sound.muted = !sound.muted;
    setSoundButton();
    if (sound.muted) {
      pauseSong();
    } else {
      startSong();
    }
  }

  function onFirstGesture() {
    startSong();
  }

  function onKeyDown(event) {
    if (event.key === "Tab") return;
    onFirstGesture();
    var key = event.key;
    if (key !== "Enter" && key !== " " && key !== "ArrowDown" && key !== "PageDown") {
      return;
    }
    if (state.phase === "choice" || state.phase === "poem" || state.phase === "closing") return;
    event.preventDefault();
    handleAdvanceIntent();
  }

  function onWheel(event) {
    onFirstGesture();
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

  function onPointerUpSound(event) {
    if (event.target.closest && event.target.closest("#soundToggle")) return;
    onFirstGesture();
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

  if (soundToggle) {
    soundToggle.addEventListener("click", toggleSound);
    setSoundButton();
  }

  if (songChoice) {
    songChoice.addEventListener("click", function (event) {
      var button = event.target.closest("[data-song]");
      if (!button) return;
      previewSong(button.getAttribute("data-song"), button.getAttribute("data-title"));
    });
  }

  if (songConfirmYes) {
    songConfirmYes.addEventListener("click", function () {
      if (!sound.previewSrc) return;
      beginExperience(sound.previewSrc);
    });
  }

  if (songConfirmNo) {
    songConfirmNo.addEventListener("click", function () {
      stopPreview(true);
      var firstChoice = songChoice && songChoice.querySelector("[data-song]");
      if (firstChoice) firstChoice.focus({ preventScroll: true });
    });
  }

  if (themeSong) {
    themeSong.addEventListener("timeupdate", function () {
      if (!sound.previewing || themeSong.currentTime < 18) return;
      themeSong.currentTime = 0;
      themeSong.play();
    });
    themeSong.addEventListener("ended", function () {
      if (!sound.previewing) return;
      themeSong.currentTime = 0;
      themeSong.play();
    });
  }

  if (themeSong) {
    themeSong.volume = 0;
    themeSong.loop = true;
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("wheel", onWheel, { passive: true });
  window.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointerup", onPointerUpSound);
  window.addEventListener("click", onClick);
  sceneEl.addEventListener("scroll", onSceneScroll, { passive: true });
  document.addEventListener("visibilitychange", function () {
    if (!themeSong || sound.muted || !sound.started) return;
    if (document.hidden) {
      themeSong.pause();
    } else {
      startSong();
    }
  });

  if (!scenes.length) {
    sceneEl.textContent = "Le texte n'a pas pu être chargé.";
    return;
  }

  if (songChoice) {
    var firstChoice = songChoice.querySelector("[data-song]");
    if (firstChoice) firstChoice.focus({ preventScroll: true });
  }
})();
