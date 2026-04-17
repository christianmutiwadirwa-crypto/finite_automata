const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const DIAGRAM_STATES = {
  username: ["q0", "q1", "q2", "q3", "q4", "NA"],
  password: ["q0", "q1", "q2", "q3", "q4", "q5", "p1", "p2", "p3", "p4", "p5", "qF"],
};

function isLetter(char) {
  return /^[A-Za-z]$/.test(char);
}

function isAlphaNumeric(char) {
  return /^[A-Za-z0-9]$/.test(char);
}

function isDigit(char) {
  return /^[0-9]$/.test(char);
}

function buildStep(index, phase, symbol, fromState, toState, fromViz, toViz, edgeKey, status, note) {
  return {
    index,
    phase,
    symbol,
    fromState,
    toState,
    fromViz,
    toViz,
    edgeKey,
    status,
    note,
  };
}

function validateUsername(username) {
  const steps = [];
  let state = "q0";

  if (typeof username !== "string") {
    return {
      valid: false,
      reason: "Username must be a string",
      finalState: null,
      reachedFinal: false,
      phase: "username",
      steps,
    };
  }

  if (username.length > 15) {
    return {
      valid: false,
      reason: "Username length must be at most 15",
      finalState: state,
      reachedFinal: false,
      phase: "username",
      steps,
    };
  }

  for (let i = 0; i < username.length; i += 1) {
    const symbol = username[i];

    if (state === "NA") {
      steps.push(buildStep(i, "username", symbol, "NA", "NA", "NA", "NA", "NA_to_NA", "reject", "dead state self-loop"));
      continue;
    }

    if (!isAlphaNumeric(symbol)) {
      steps.push(
        buildStep(
          i,
          "username",
          symbol,
          state,
          "NA",
          state,
          "NA",
          `${state}_to_NA`,
          "reject",
          "character is not in [A-Za-z0-9]"
        )
      );
      state = "NA";
      break;
    }

    if (state === "q0") {
      if (isLetter(symbol)) {
        steps.push(buildStep(i, "username", symbol, "q0", "q1", "q0", "q1", "q0_to_q1", "continue", "first character accepted"));
        state = "q1";
      } else {
        steps.push(buildStep(i, "username", symbol, "q0", "NA", "q0", "NA", "q0_to_NA", "reject", "q0 accepts letters only"));
        state = "NA";
        break;
      }
      continue;
    }

    if (state === "q1") {
      steps.push(buildStep(i, "username", symbol, "q1", "q2", "q1", "q2", "q1_to_q2", "continue", "q1 accepts [A-Za-z0-9]"));
      state = "q2";
      continue;
    }

    if (state === "q2") {
      steps.push(buildStep(i, "username", symbol, "q2", "q3", "q2", "q3", "q2_to_q3", "continue", "q2 accepts [A-Za-z0-9]"));
      state = "q3";
      continue;
    }

    if (state === "q3") {
      steps.push(buildStep(i, "username", symbol, "q3", "q4", "q3", "q4", "q3_to_q4", "continue", "q3 accepts [A-Za-z0-9]"));
      state = "q4";
      continue;
    }

    steps.push(buildStep(i, "username", symbol, "q4", "q4", "q4", "q4", "q4_to_q4", "continue", "q4 self-loop on [A-Za-z0-9]"));
  }

  if (state === "NA") {
    return {
      valid: false,
      reason: "Rejected: transitioned to dead state NA",
      finalState: "NA",
      reachedFinal: false,
      phase: "username",
      steps,
    };
  }

  if (username.length < 4 || state !== "q4") {
    return {
      valid: false,
      reason: "Username must be at least 4 characters",
      finalState: state,
      reachedFinal: false,
      phase: "username",
      steps,
    };
  }

  return {
    valid: true,
    reason: null,
    finalState: "q4",
    reachedFinal: true,
    phase: "username",
    steps,
  };
}

function validatePassword(password) {
  const steps = [];
  let state = "q0";

  if (typeof password !== "string") {
    return {
      valid: false,
      reason: "Password must be a string",
      finalState: null,
      reachedFinal: false,
      phase: "password",
      steps,
    };
  }

  if (password.length > 20) {
    return {
      valid: false,
      reason: "Password length must be at most 20",
      finalState: state,
      reachedFinal: false,
      phase: "password",
      steps,
    };
  }

  for (let i = 0; i < password.length; i += 1) {
    const symbol = password[i];
    const digit = isDigit(symbol);

    if (state === "q0") {
      if (digit) {
        steps.push(buildStep(i, "password", symbol, "q0", "p1", "q0", "p1", "q0_digit_p1", "continue", "[0-9] transition"));
        state = "p1";
      } else {
        steps.push(buildStep(i, "password", symbol, "q0", "q1", "q0", "q1", "q0_sigma_q1", "continue", "Σ transition"));
        state = "q1";
      }
      continue;
    }

    if (state === "q1") {
      if (digit) {
        steps.push(buildStep(i, "password", symbol, "q1", "p2", "q1", "p2", "q1_digit_p2", "continue", "[0-9] transition"));
        state = "p2";
      } else {
        steps.push(buildStep(i, "password", symbol, "q1", "q2", "q1", "q2", "q1_sigma_q2", "continue", "Σ transition"));
        state = "q2";
      }
      continue;
    }

    if (state === "q2") {
      if (digit) {
        steps.push(buildStep(i, "password", symbol, "q2", "p3", "q2", "p3", "q2_digit_p3", "continue", "[0-9] transition"));
        state = "p3";
      } else {
        steps.push(buildStep(i, "password", symbol, "q2", "q3", "q2", "q3", "q2_sigma_q3", "continue", "Σ transition"));
        state = "q3";
      }
      continue;
    }

    if (state === "q3") {
      if (digit) {
        steps.push(buildStep(i, "password", symbol, "q3", "p4", "q3", "p4", "q3_digit_p4", "continue", "[0-9] transition"));
        state = "p4";
      } else {
        steps.push(buildStep(i, "password", symbol, "q3", "q4", "q3", "q4", "q3_sigma_q4", "continue", "Σ transition"));
        state = "q4";
      }
      continue;
    }

    if (state === "q4") {
      if (digit) {
        steps.push(buildStep(i, "password", symbol, "q4", "p5", "q4", "p5", "q4_digit_p5", "continue", "[0-9] transition"));
        state = "p5";
      } else {
        steps.push(buildStep(i, "password", symbol, "q4", "q5", "q4", "q5", "q4_sigma_q5", "continue", "Σ transition"));
        state = "q5";
      }
      continue;
    }

    if (state === "q5") {
      if (digit) {
        steps.push(buildStep(i, "password", symbol, "q5", "qF", "q5", "qF", "q5_digit_qF", "continue", "[0-9] transition"));
        state = "qF";
      } else {
        steps.push(buildStep(i, "password", symbol, "q5", "q5", "q5", "q5", "q5_sigma_q5", "continue", "Σ transition"));
      }
      continue;
    }

    if (state === "p1") {
      steps.push(buildStep(i, "password", symbol, "p1", "p2", "p1", "p2", "p1_omega_p2", "continue", "Ω transition"));
      state = "p2";
      continue;
    }

    if (state === "p2") {
      steps.push(buildStep(i, "password", symbol, "p2", "p3", "p2", "p3", "p2_omega_p3", "continue", "Ω transition"));
      state = "p3";
      continue;
    }

    if (state === "p3") {
      steps.push(buildStep(i, "password", symbol, "p3", "p4", "p3", "p4", "p3_omega_p4", "continue", "Ω transition"));
      state = "p4";
      continue;
    }

    if (state === "p4") {
      steps.push(buildStep(i, "password", symbol, "p4", "p5", "p4", "p5", "p4_omega_p5", "continue", "Ω transition"));
      state = "p5";
      continue;
    }

    if (state === "p5") {
      steps.push(buildStep(i, "password", symbol, "p5", "qF", "p5", "qF", "p5_omega_qF", "continue", "Ω transition"));
      state = "qF";
      continue;
    }

    steps.push(buildStep(i, "password", symbol, "qF", "qF", "qF", "qF", "qF_omega_qF", "continue", "Ω self-loop"));
  }

  if (password.length < 6) {
    return {
      valid: false,
      reason: "Password must be at least 6 characters",
      finalState: state,
      reachedFinal: false,
      phase: "password",
      steps,
    };
  }

  if (state !== "qF") {
    return {
      valid: false,
      reason: "Password must contain at least one digit",
      finalState: state,
      reachedFinal: false,
      phase: "password",
      steps,
    };
  }

  return {
    valid: true,
    reason: null,
    finalState: "qF",
    reachedFinal: true,
    phase: "password",
    steps,
  };
}

app.post("/validate-username", (req, res) => {
  const { username } = req.body;
  const usernameResult = validateUsername(username);

  return res.json({
    valid: usernameResult.valid,
    reason: usernameResult.reason,
    phase: "username",
    trace: usernameResult.steps,
    finalState: usernameResult.finalState,
    reachedFinal: usernameResult.reachedFinal,
    diagramStates: DIAGRAM_STATES,
  });
});

app.post("/validate-password", (req, res) => {
  const { username, password } = req.body;
  const usernameResult = validateUsername(username);

  if (!usernameResult.valid) {
    return res.status(400).json({
      valid: false,
      reason: "Username must be accepted before password validation",
      phase: "password",
      trace: [],
      finalState: null,
      reachedFinal: false,
      diagramStates: DIAGRAM_STATES,
    });
  }

  const passwordResult = validatePassword(password);

  return res.json({
    valid: passwordResult.valid,
    reason: passwordResult.reason,
    phase: "password",
    trace: passwordResult.steps,
    finalState: passwordResult.finalState,
    reachedFinal: passwordResult.reachedFinal,
    diagramStates: DIAGRAM_STATES,
  });
});

app.listen(PORT, () => {
  console.log(`Automata Validator App listening on http://localhost:${PORT}`);
});