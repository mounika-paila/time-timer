"use strict";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));
const SECOND = 1000;

const countdown = {
  totalMs: 0,
  remainingMs: 0,
  deadline: null,
  running: false
};

const stopwatch = {
  elapsedMs: 0,
  startedAt: null,
  running: false,
  laps: []
};

const sessionDurations = {
  work: 25 * 60,
  short: 5 * 60,
  long: 15 * 60
};

const sessionNames = {
  work: "Focus session",
  short: "Short break",
  long: "Long break"
};

const pomodoro = {
  type: "work",
  remainingMs: sessionDurations.work * SECOND,
  deadline: null,
  running: false,
  completedWork: 0
};

let muted = false;
let tickerId = null;
let audioContext = null;

function pad(value) {
  return String(value).padStart(2, "0");
}

function formatClock(milliseconds, includeHours = true) {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / SECOND));
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const hours = Math.floor(totalSeconds / 3600);

  return includeHours || hours > 0
    ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(Math.floor(totalSeconds / 60))}:${pad(seconds)}`;
}

function setFeedback(element, message, isError = false) {
  element.textContent = message;
  element.classList.toggle("is-error", isError);
}

function updateDate() {
  const now = new Date();
  $("#current-date").textContent = new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(now);

  const hour = now.getHours();
  $("#welcome-message").textContent = hour < 12
    ? "Good morning. Make this moment count."
    : hour < 18
      ? "Good afternoon. Make this moment count."
      : "Good evening. Make this moment count.";
}

function setStatus(element, label, running) {
  element.textContent = label;
  element.classList.toggle("is-running", running);
}

function setProgress(element, progress) {
  const percent = Math.max(0, Math.min(100, progress * 100));
  element.style.setProperty("--progress", `${percent}%`);
}

function renderCountdown(now = Date.now()) {
  if (countdown.running) {
    countdown.remainingMs = Math.max(0, countdown.deadline - now);
  }
  $("#countdown-display").textContent = formatClock(countdown.remainingMs);
  const progress = countdown.totalMs > 0
    ? 1 - countdown.remainingMs / countdown.totalMs
    : 0;
  setProgress($("#countdown-face"), progress);

  const inputsDisabled = countdown.running || countdown.remainingMs > 0;
  $$("#countdown-inputs input").forEach((input) => {
    input.disabled = inputsDisabled;
  });
  $("#countdown-start").disabled = countdown.running || countdown.remainingMs > 0;
  $("#countdown-pause").disabled = !countdown.running;
  $("#countdown-pause").innerHTML = countdown.running
    ? '<span aria-hidden="true">Ⅱ</span> Pause'
    : countdown.remainingMs > 0
      ? '<span aria-hidden="true">▶</span> Resume'
      : '<span aria-hidden="true">Ⅱ</span> Pause';
  $("#countdown-pause").disabled = !countdown.running && countdown.remainingMs <= 0;
  $("#countdown-reset").disabled = countdown.totalMs === 0;

  if (countdown.running) {
    setStatus($("#countdown-status"), "RUNNING", true);
    $("#countdown-caption").textContent = "HOURS  :  MINUTES  :  SECONDS";
  } else if (countdown.remainingMs > 0) {
    setStatus($("#countdown-status"), "PAUSED", false);
    $("#countdown-caption").textContent = "PAUSED · TAKE YOUR TIME";
  } else if (countdown.totalMs > 0) {
    setStatus($("#countdown-status"), "COMPLETE", false);
    $("#countdown-caption").textContent = "TIME'S UP · WELL DONE";
  } else {
    setStatus($("#countdown-status"), "READY", false);
    $("#countdown-caption").textContent = "HOURS  :  MINUTES  :  SECONDS";
  }
}

function renderStopwatch(now = Date.now()) {
  const elapsed = stopwatch.elapsedMs + (
    stopwatch.running ? now - stopwatch.startedAt : 0
  );
  $("#stopwatch-display").textContent = formatClock(elapsed);
  setProgress($("#stopwatch-face"), (elapsed % 60000) / 60000);
  $("#stopwatch-start").disabled = stopwatch.running;
  $("#stopwatch-start").innerHTML = elapsed > 0
    ? '<span aria-hidden="true">▶</span> Resume'
    : '<span aria-hidden="true">▶</span> Start';
  $("#stopwatch-pause").disabled = !stopwatch.running;
  $("#stopwatch-lap").disabled = !stopwatch.running;
  $("#stopwatch-reset").disabled = elapsed === 0 && stopwatch.laps.length === 0;
  $("#stopwatch-pause").innerHTML = stopwatch.running
    ? '<span aria-hidden="true">Ⅱ</span> Pause'
    : '<span aria-hidden="true">Ⅱ</span> Pause';
  setStatus(
    $("#stopwatch-status"),
    stopwatch.running ? "RUNNING" : elapsed > 0 ? "PAUSED" : "READY",
    stopwatch.running
  );
}

function renderLaps() {
  const list = $("#lap-list");
  $("#lap-count").textContent = `${stopwatch.laps.length} ${stopwatch.laps.length === 1 ? "LAP" : "LAPS"}`;
  list.replaceChildren();

  if (stopwatch.laps.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty-laps";
    empty.textContent = "Your laps will show up here.";
    list.append(empty);
    return;
  }

  stopwatch.laps.forEach((lap, index) => {
    const row = document.createElement("li");
    const label = document.createElement("span");
    const value = document.createElement("span");
    label.textContent = `Lap ${stopwatch.laps.length - index}`;
    value.textContent = formatClock(lap.elapsed);
    row.append(label, value);
    list.append(row);
  });
}

function renderPomodoro(now = Date.now()) {
  if (pomodoro.running) {
    pomodoro.remainingMs = Math.max(0, pomodoro.deadline - now);
  }

  const durationMs = sessionDurations[pomodoro.type] * SECOND;
  $("#pomodoro-display").textContent = formatClock(pomodoro.remainingMs, false);
  $("#session-label").textContent = sessionNames[pomodoro.type].toUpperCase();
  setProgress($("#pomodoro-face"), 1 - pomodoro.remainingMs / durationMs);
  setStatus(
    $("#pomodoro-status"),
    pomodoro.running ? "IN SESSION" : pomodoro.remainingMs < durationMs ? "PAUSED" : "READY",
    pomodoro.running
  );
  $("#pomodoro-start").disabled = pomodoro.running;
  $("#pomodoro-start").innerHTML = pomodoro.running
    ? '<span aria-hidden="true">▶</span> Running'
    : `<span aria-hidden="true">▶</span> ${pomodoro.remainingMs < durationMs ? "Resume" : "Start " + (pomodoro.type === "work" ? "focus" : "break")}`;
  $("#pomodoro-pause").disabled = !pomodoro.running;
  $("#pomodoro-pause").innerHTML = pomodoro.running
    ? '<span aria-hidden="true">Ⅱ</span> Pause'
    : '<span aria-hidden="true">Ⅱ</span> Pause';
  $("#pomodoro-caption").textContent = pomodoro.type === "work"
    ? `SESSION ${pomodoro.completedWork + 1} · ${pomodoro.running ? "STAY IN THE FLOW" : "READY WHEN YOU ARE"}`
    : `AFTER ${pomodoro.completedWork} FOCUS ${pomodoro.completedWork === 1 ? "SESSION" : "SESSIONS"} · ${pomodoro.running ? "TAKE A BREATH" : "REST WELL"}`;
  $("#completed-count").textContent = String(pomodoro.completedWork);

  const focusInCycle = pomodoro.type === "long" ? 4 : pomodoro.completedWork % 4;
  $("#session-dots").textContent = Array.from({ length: 4 }, (_, index) =>
    index < focusInCycle ? "●" : "○"
  ).join(" ");
  $("#session-dots").setAttribute("aria-label", `${focusInCycle} of 4 focus sessions completed in this cycle`);

  $$(".session-chip").forEach((button) => {
    const selected = button.dataset.session === pomodoro.type;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-pressed", String(selected));
    button.disabled = pomodoro.running;
  });
}

function renderAll(now = Date.now()) {
  renderCountdown(now);
  renderStopwatch(now);
  renderPomodoro(now);
}

// One shared ticker drives every clock; elapsed time comes from timestamps, not tick counts.
function syncTicker() {
  const shouldTick = countdown.running || stopwatch.running || pomodoro.running;
  if (shouldTick && tickerId === null) {
    tickerId = window.setInterval(tick, 100);
  } else if (!shouldTick && tickerId !== null) {
    window.clearInterval(tickerId);
    tickerId = null;
  }
}

function playTone() {
  if (muted) return;

  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    audioContext = audioContext || new AudioContextClass();
    if (audioContext.state === "suspended") {
      audioContext.resume().catch(() => {});
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(740, audioContext.currentTime);
    oscillator.frequency.setValueAtTime(990, audioContext.currentTime + 0.18);
    gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.12, audioContext.currentTime + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + 0.55);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.56);
  } catch (error) {
    console.warn("Sound notification could not be played.", error);
  }
}

function finishCountdown() {
  countdown.remainingMs = 0;
  countdown.deadline = null;
  countdown.running = false;
  setFeedback($("#countdown-feedback"), "Time’s up! Your countdown is complete.");
  playTone();
  renderAll();
  syncTicker();
}

function advancePomodoro(now) {
  let transitions = 0;

  // Carry any inactive-tab delay into following sessions instead of losing time.
  while (pomodoro.running && pomodoro.deadline <= now && transitions < 100000) {
    const boundary = pomodoro.deadline;
    if (pomodoro.type === "work") {
      pomodoro.completedWork += 1;
      pomodoro.type = pomodoro.completedWork % 4 === 0 ? "long" : "short";
    } else {
      pomodoro.type = "work";
    }
    pomodoro.remainingMs = sessionDurations[pomodoro.type] * SECOND;
    pomodoro.deadline = boundary + pomodoro.remainingMs;
    transitions += 1;
  }

  if (transitions > 0) {
    setFeedback(
      $("#pomodoro-feedback"),
      `${sessionNames[pomodoro.type]} started automatically. Keep your rhythm.`
    );
    playTone();
  }
}

function tick() {
  const now = Date.now();

  if (countdown.running && countdown.deadline <= now) {
    finishCountdown();
    return;
  }

  if (pomodoro.running) {
    advancePomodoro(now);
  }

  renderAll(now);
  syncTicker();
}

function readCountdownDuration() {
  const fields = [
    { input: $("#input-hours"), max: 999, label: "Hours" },
    { input: $("#input-minutes"), max: 59, label: "Minutes" },
    { input: $("#input-seconds"), max: 59, label: "Seconds" }
  ];
  const values = [];

  for (const field of fields) {
    const raw = field.input.value.trim();
    const value = raw === "" ? 0 : Number(raw);
    if (!Number.isInteger(value) || value < 0 || value > field.max) {
      throw new Error(`${field.label} must be a whole number between 0 and ${field.max}.`);
    }
    values.push(value);
  }

  const seconds = values[0] * 3600 + values[1] * 60 + values[2];

  if (seconds <= 0) {
    throw new Error("Enter a duration of at least one second.");
  }
  return seconds * SECOND;
}

function startCountdown() {
  try {
    const durationMs = readCountdownDuration();
    countdown.totalMs = durationMs;
    countdown.remainingMs = durationMs;
    countdown.deadline = Date.now() + durationMs;
    countdown.running = true;
    setFeedback($("#countdown-feedback"), "Timer is running. You’ve got this.");
    renderAll();
    syncTicker();
  } catch (error) {
    setFeedback($("#countdown-feedback"), error.message, true);
  }
}

function pauseCountdown() {
  if (countdown.running) {
    const now = Date.now();
    if (countdown.deadline <= now) {
      finishCountdown();
      return;
    }
    countdown.remainingMs = countdown.deadline - now;
    countdown.running = false;
    countdown.deadline = null;
    setFeedback($("#countdown-feedback"), "Timer paused. Resume when you’re ready.");
  } else if (countdown.remainingMs > 0) {
    countdown.deadline = Date.now() + countdown.remainingMs;
    countdown.running = true;
    setFeedback($("#countdown-feedback"), "Timer resumed. Keep going.");
  }
  renderAll();
  syncTicker();
}

function resetCountdown() {
  countdown.running = false;
  countdown.deadline = null;
  countdown.totalMs = 0;
  countdown.remainingMs = 0;
  $$("#countdown-inputs input").forEach((input) => {
    input.disabled = false;
    input.value = "";
  });
  setFeedback($("#countdown-feedback"), "Set a time above and you’re ready to go.");
  renderAll();
  syncTicker();
}

function toggleStopwatch() {
  if (stopwatch.running) {
    stopwatch.elapsedMs += Date.now() - stopwatch.startedAt;
    stopwatch.startedAt = null;
    stopwatch.running = false;
    setFeedback($("#stopwatch-feedback"), "Stopwatch paused.");
  } else {
    stopwatch.startedAt = Date.now();
    stopwatch.running = true;
    setFeedback($("#stopwatch-feedback"), "Stopwatch is running.");
  }
  renderAll();
  syncTicker();
}

function recordLap() {
  if (!stopwatch.running) return;
  const elapsed = stopwatch.elapsedMs + (Date.now() - stopwatch.startedAt);
  stopwatch.laps.unshift({ elapsed });
  renderLaps();
}

function resetStopwatch() {
  stopwatch.elapsedMs = 0;
  stopwatch.startedAt = null;
  stopwatch.running = false;
  stopwatch.laps = [];
  renderLaps();
  setFeedback($("#stopwatch-feedback"), "Stopwatch reset. Ready when you are.");
  renderAll();
  syncTicker();
}

function startPomodoro() {
  pomodoro.deadline = Date.now() + pomodoro.remainingMs;
  pomodoro.running = true;
  setFeedback($("#pomodoro-feedback"), `${sessionNames[pomodoro.type]} in progress. One thing at a time.`);
  renderAll();
  syncTicker();
}

function pausePomodoro() {
  if (!pomodoro.running) return;
  const now = Date.now();
  if (pomodoro.deadline <= now) {
    advancePomodoro(now);
  }
  if (!pomodoro.running) return;
  pomodoro.remainingMs = Math.max(0, pomodoro.deadline - now);
  pomodoro.deadline = null;
  pomodoro.running = false;
  setFeedback($("#pomodoro-feedback"), "Session paused. Take a moment, then resume.");
  renderAll();
  syncTicker();
}

function resetPomodoro() {
  pomodoro.running = false;
  pomodoro.deadline = null;
  pomodoro.type = "work";
  pomodoro.remainingMs = sessionDurations.work * SECOND;
  pomodoro.completedWork = 0;
  setFeedback($("#pomodoro-feedback"), "Ready for one focused session?");
  renderAll();
  syncTicker();
}

function selectPomodoroSession(type) {
  if (pomodoro.running || !sessionDurations[type]) return;
  pomodoro.type = type;
  pomodoro.remainingMs = sessionDurations[type] * SECOND;
  pomodoro.deadline = null;
  setFeedback($("#pomodoro-feedback"), `${sessionNames[type]} selected.`);
  renderAll();
}

function selectTab(tab) {
  const targetPanel = tab.dataset.panel;
  $$(".tab").forEach((button) => {
    const selected = button === tab;
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-selected", String(selected));
    button.tabIndex = selected ? 0 : -1;
  });
  $$(".timer-panel").forEach((panel) => {
    panel.hidden = panel.id !== `panel-${targetPanel}`;
  });
}

function initialize() {
  updateDate();
  window.setInterval(updateDate, 60000);

  $$(".tab").forEach((tab, index, tabs) => {
    tab.addEventListener("click", () => selectTab(tab));
    tab.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      const direction = event.key === "ArrowRight" ? 1 : -1;
      const next = tabs[(index + direction + tabs.length) % tabs.length];
      next.focus();
      selectTab(next);
    });
  });

  $("#countdown-start").addEventListener("click", startCountdown);
  $("#countdown-pause").addEventListener("click", pauseCountdown);
  $("#countdown-reset").addEventListener("click", resetCountdown);
  $("#stopwatch-start").addEventListener("click", toggleStopwatch);
  $("#stopwatch-pause").addEventListener("click", toggleStopwatch);
  $("#stopwatch-lap").addEventListener("click", recordLap);
  $("#stopwatch-reset").addEventListener("click", resetStopwatch);
  $("#pomodoro-start").addEventListener("click", startPomodoro);
  $("#pomodoro-pause").addEventListener("click", pausePomodoro);
  $("#pomodoro-reset").addEventListener("click", resetPomodoro);

  $$(".session-chip").forEach((button) => {
    button.addEventListener("click", () => selectPomodoroSession(button.dataset.session));
  });

  $("#sound-toggle").addEventListener("click", () => {
    muted = !muted;
    $("#sound-toggle").setAttribute("aria-pressed", String(muted));
    $("#sound-toggle").setAttribute("aria-label", muted ? "Unmute sounds" : "Mute sounds");
    $("#sound-icon").textContent = muted ? "♫̸" : "♫";
    $("#sound-label").textContent = muted ? "Sound off" : "Sound on";
  });

  renderAll();
  renderLaps();
}

initialize();
