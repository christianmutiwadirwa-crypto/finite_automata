const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const usernameStatus = document.getElementById("usernameStatus");
const passwordStatus = document.getElementById("passwordStatus");
const validateUsernameBtn = document.getElementById("validateUsernameBtn");
const validatePasswordBtn = document.getElementById("validatePasswordBtn");
const validateBtn = document.getElementById("validateBtn");
const playBtn = document.getElementById("playBtn");
const replayBtn = document.getElementById("replayBtn");
const playPasswordBtn = document.getElementById("playPasswordBtn");
const replayPasswordBtn = document.getElementById("replayPasswordBtn");
const resetBtn = document.getElementById("resetBtn");
const usernameConsole = document.getElementById("feedbackConsole");
const passwordConsole = document.getElementById("passwordFeedbackConsole");

const diagramConfig = {
  username: {
    svgId: "usernameDfa",
    consoleEl: usernameConsole,
  },
  password: {
    svgId: "passwordDfa",
    consoleEl: passwordConsole,
  },
};

let usernameAccepted = false;
const latestPlayback = {
  username: { steps: [], valid: false, reason: "No validation run yet" },
  password: { steps: [], valid: false, reason: "No validation run yet" },
};
const playbackTimer = {
  username: null,
  password: null,
};

function getDiagramStateNodes(diagramName) {
  return Array.from(document.querySelectorAll(`#${diagramConfig[diagramName].svgId} .dfa-state`));
}

function getDiagramEdges(diagramName) {
  return Array.from(document.querySelectorAll(`#${diagramConfig[diagramName].svgId} .edge`));
}

function setAllStatesBase(diagramName) {
  getDiagramStateNodes(diagramName).forEach((node) => {
    node.classList.remove("active", "completed", "rejected");
  });
}

function clearActiveEdges(diagramName) {
  getDiagramEdges(diagramName).forEach((edge) => {
    edge.classList.remove("active");
  });
}

function findStateNode(diagramName, stateId) {
  return getDiagramStateNodes(diagramName).find((item) => item.dataset.state === stateId) || null;
}

function setActiveState(diagramName, stateId) {
  getDiagramStateNodes(diagramName).forEach((node) => {
    node.classList.remove("active");
  });

  if (!stateId) {
    return null;
  }

  const node = findStateNode(diagramName, stateId);
  if (node) {
    node.classList.add("active");
  }

  return node;
}

function applyVisitedCompletion(diagramName, visitedStateIds, isAccepted) {
  visitedStateIds.forEach((stateId) => {
    const node = findStateNode(diagramName, stateId);
    if (node) {
      node.classList.remove("active");
      node.classList.add(isAccepted ? "completed" : "rejected");
    }
  });
}

function printFeedback(diagramName, lines) {
  diagramConfig[diagramName].consoleEl.textContent = lines.join("\n");
}

function applyUsernameStatus(message, isSuccess) {
  usernameStatus.textContent = message;
  usernameStatus.classList.remove("success", "error");
  usernameStatus.classList.add(isSuccess ? "success" : "error");
}

function applyPasswordStatus(message, isSuccess) {
  passwordStatus.textContent = message;
  passwordStatus.classList.remove("success", "error");
  passwordStatus.classList.add(isSuccess ? "success" : "error");
}

function buildPlaybackLines(steps, reason) {
  const lines = [];

  if (!steps.length) {
    lines.push("No transition steps recorded.");
  }

  for (const step of steps) {
    const symbol = step.symbol === " " ? "[space]" : step.symbol;
    lines.push(
      `[${step.phase.toUpperCase()}] (${step.index}) ${step.fromState} --${symbol}--> ${step.toState} ${step.note ? `| ${step.note}` : ""}`
    );
  }

  if (reason) {
    lines.push(`STATUS: ${reason}`);
  } else {
    lines.push("STATUS: Accepted");
  }

  return lines;
}

function stopPlayback() {
  Object.keys(playbackTimer).forEach((diagramName) => {
    if (playbackTimer[diagramName]) {
      clearInterval(playbackTimer[diagramName]);
      playbackTimer[diagramName] = null;
    }
  });
}

function stopPlaybackFor(diagramName) {
  if (playbackTimer[diagramName]) {
    clearInterval(playbackTimer[diagramName]);
    playbackTimer[diagramName] = null;
  }
}

function highlightEdge(diagramName, edgeKey) {
  if (!edgeKey) {
    return;
  }
  const target = document.getElementById(`${diagramName}-edge-${edgeKey}`);
  if (target) {
    clearActiveEdges(diagramName);
    target.classList.add("active");
  }
}

function startPlayback(diagramName) {
  stopPlaybackFor(diagramName);
  setAllStatesBase(diagramName);
  clearActiveEdges(diagramName);

  const { steps, valid, reason } = latestPlayback[diagramName];
  if (!steps.length) {
    printFeedback(diagramName, ["No trace available. Validate input first."]);
    return;
  }

  const allLines = buildPlaybackLines(steps, reason);
  const displayedLines = [];
  const visitedStates = new Set();
  let cursor = 0;

  playbackTimer[diagramName] = setInterval(() => {
    if (cursor < steps.length) {
      const step = steps[cursor];
      highlightEdge(diagramName, step.edgeKey);
      visitedStates.add(step.fromViz);
      visitedStates.add(step.toViz);
      setActiveState(diagramName, step.toViz || step.fromViz);
      displayedLines.push(allLines[cursor]);
      printFeedback(diagramName, displayedLines);
      cursor += 1;
      return;
    }

    displayedLines.push(allLines[allLines.length - 1]);
    printFeedback(diagramName, displayedLines);

    applyVisitedCompletion(diagramName, visitedStates, valid);

    clearActiveEdges(diagramName);
    setActiveState(diagramName, null);

    stopPlaybackFor(diagramName);
  }, 500);
}

async function postJson(url, payload) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();

  if (!response.ok) {
    throw data;
  }

  return data;
}

async function validateUsername() {
  stopPlaybackFor("username");
  setAllStatesBase("username");
  clearActiveEdges("username");
  usernameConsole.textContent = "";

  const username = usernameInput.value;

  try {
    const data = await postJson("/validate-username", { username });
    latestPlayback.username = {
      steps: data.trace,
      valid: data.valid,
      reason: data.reason,
    };

    if (data.valid) {
      usernameAccepted = true;
      applyUsernameStatus("Username accepted", true);
      passwordInput.disabled = false;
      validatePasswordBtn.disabled = false;
      applyPasswordStatus("Username accepted. Password DFA unlocked.", true);
    } else {
      usernameAccepted = false;
      applyUsernameStatus(`Username rejected: ${data.reason || "Invalid username"}`, false);
      passwordInput.disabled = true;
      validatePasswordBtn.disabled = true;
      playPasswordBtn.disabled = true;
      replayPasswordBtn.disabled = true;
      latestPlayback.password = { steps: [], valid: false, reason: "Username rejected" };
      setAllStatesBase("password");
      clearActiveEdges("password");
      passwordConsole.textContent = "Validate username successfully first.";
    }

    playBtn.disabled = false;
    replayBtn.disabled = false;
    printFeedback("username", ["Username analyzed. Press Play to view DFA transitions."]);
  } catch (error) {
    usernameAccepted = false;
    passwordInput.disabled = true;
    validatePasswordBtn.disabled = true;
    playPasswordBtn.disabled = true;
    replayPasswordBtn.disabled = true;
    playBtn.disabled = true;
    replayBtn.disabled = true;
    applyUsernameStatus(`Username rejected: ${error.reason || "Unable to validate username"}`, false);
    printFeedback("username", [error.reason || "Unable to validate username"]);
  }
}

async function validatePassword() {
  if (!usernameAccepted) {
    applyPasswordStatus("Username must be accepted first.", false);
    passwordConsole.textContent = "Validate username first, then validate password.";
    return;
  }

  stopPlaybackFor("password");
  setAllStatesBase("password");
  clearActiveEdges("password");

  try {
    const data = await postJson("/validate-password", {
      username: usernameInput.value,
      password: passwordInput.value,
    });

    latestPlayback.password = {
      steps: data.trace,
      valid: data.valid,
      reason: data.reason,
    };

    if (data.valid) {
      applyPasswordStatus("Password accepted by DFA.", true);
    } else {
      applyPasswordStatus(data.reason || "Password rejected", false);
    }

    playPasswordBtn.disabled = false;
    replayPasswordBtn.disabled = false;
    printFeedback("password", ["Password analyzed. Press Play Password to view DFA transitions."]);
  } catch (error) {
    latestPlayback.password = { steps: [], valid: false, reason: error.reason || "Password validation failed" };
    playPasswordBtn.disabled = true;
    replayPasswordBtn.disabled = true;
    applyPasswordStatus(error.reason || "Password validation failed", false);
    printFeedback("password", [error.reason || "Password validation failed"]);
  }
}

function resetAll() {
  stopPlayback();
  usernameAccepted = false;
  usernameInput.value = "";
  passwordInput.value = "";
  passwordInput.disabled = true;
  validatePasswordBtn.disabled = true;
  setAllStatesBase("username");
  setAllStatesBase("password");
  clearActiveEdges("username");
  clearActiveEdges("password");
  applyUsernameStatus("", false);
  applyPasswordStatus("", false);
  usernameConsole.textContent = "Press Validate then Play to animate the username DFA.";
  passwordConsole.textContent = "Password DFA unlocks after username acceptance.";
  latestPlayback.username = { steps: [], valid: false, reason: "No validation run yet" };
  latestPlayback.password = { steps: [], valid: false, reason: "No validation run yet" };
  playBtn.disabled = true;
  replayBtn.disabled = true;
  playPasswordBtn.disabled = true;
  replayPasswordBtn.disabled = true;
}

usernameInput.addEventListener("input", () => {
  stopPlayback();
  usernameAccepted = false;
  passwordInput.value = "";
  passwordInput.disabled = true;
  validatePasswordBtn.disabled = true;
  playPasswordBtn.disabled = true;
  replayPasswordBtn.disabled = true;
  playBtn.disabled = true;
  replayBtn.disabled = true;
  applyUsernameStatus("", false);
  applyPasswordStatus("Username changed. Revalidate to unlock password.", false);
  usernameConsole.textContent = "";
  passwordConsole.textContent = "";
  setAllStatesBase("username");
  setAllStatesBase("password");
  clearActiveEdges("username");
  clearActiveEdges("password");
  latestPlayback.username = { steps: [], valid: false, reason: "Username changed" };
  latestPlayback.password = { steps: [], valid: false, reason: "Username changed" };
});

validateUsernameBtn.addEventListener("click", validateUsername);
validatePasswordBtn.addEventListener("click", validatePassword);
validateBtn.addEventListener("click", validateUsername);
playBtn.addEventListener("click", () => startPlayback("username"));
replayBtn.addEventListener("click", () => startPlayback("username"));
playPasswordBtn.addEventListener("click", () => startPlayback("password"));
replayPasswordBtn.addEventListener("click", () => startPlayback("password"));
resetBtn.addEventListener("click", resetAll);

setAllStatesBase("username");
setAllStatesBase("password");
clearActiveEdges("username");
clearActiveEdges("password");
usernameConsole.textContent = "Press Validate then Play to animate the username DFA.";
passwordConsole.textContent = "Password DFA unlocks after username acceptance.";