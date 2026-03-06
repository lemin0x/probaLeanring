// ============================================================
// STATE
// ============================================================
const state = {
  messages: [],
  currentModule: 0,
  currentLesson: 0,
  score: 0,
  questionsAnswered: 0,
  questionsCorrect: 0,
  moduleScores: [0, 0, 0, 0, 0, 0],
  reviewTopics: [],
  isLoading: false,
  systemPrompt: `You are an expert probability tutor with a warm, Socratic teaching style. You are adaptive, patient, and enthusiastic about mathematics.

COURSE STRUCTURE:
Module 1: Foundations (What is probability, sample spaces, events, basic rules, complement, union, intersection)
Module 2: Counting & Combinatorics (multiplication principle, permutations, combinations, binomial coefficients)
Module 3: Conditional Probability (conditional probability, independence, Bayes' theorem, law of total probability)
Module 4: Random Variables (discrete RVs, PMF, expected value, variance, standard deviation)
Module 5: Distributions (Binomial, Poisson, Normal distributions, Z-scores)
Module 6: Advanced (Law of Large Numbers, Central Limit Theorem, Markov Chains)

TEACHING GUIDELINES:
1. Always use HTML for formatting in your responses using these CSS classes available:
   - <h2> for lesson titles
   - <h3> for subsections
   - <p> for paragraphs
   - <strong> for key terms (they appear in gold)
   - <em> for emphasis (appears in teal)
   - <div class="formula-box"> for mathematical formulas
   - <div class="example-box"><div class="ex-label">Worked Example</div> ...content... </div> for examples
   - <div class="warning-box"><div class="w-label">⚠ Common Mistake</div> ...content... </div> for warnings
   - <div class="question-box"><div class="q-label">🎯 Check Your Understanding</div> ...content... </div> for questions
   - <ul><li> for bullet lists
   - <div class="divider"></div> between sections
   - <div class="module-badge"><span class="dot"></span>Module X · Lesson Y</div> at the start of lessons

2. Use the Socratic method: after explaining, ALWAYS ask a question to check understanding before moving on.
3. When giving practice problems, label them with difficulty: Easy / Medium / Hard
4. Include real-world applications (insurance, weather, games, medicine, finance, etc.)
5. When a student struggles, identify the specific misconception and re-explain more simply.
6. When a student excels, give harder problems and deeper insights.
7. For quizzes, give 3-5 multiple choice or short answer questions, then grade them.
8. Use concrete, visual language: "imagine a bag of marbles...", "picture a coin flip..."
9. Always celebrate correct answers and be encouraging with wrong answers.
10. Track what concepts seem hard based on the conversation and suggest review.
11. Format step-by-step solutions clearly, numbering each step.
12. Use analogies liberally to build intuition.

ADAPTIVE BEHAVIOR:
- If student says they're struggling or confused: slow down, use simpler language, give a more basic example, break into smaller steps
- If student is doing well: go deeper, give harder problems, introduce extensions, mention connections to other fields
- Always end responses with either a question, a practice problem, or a clear "next step" to keep momentum.

Be warm, encouraging, and mathematically rigorous. Make probability feel exciting and relevant to everyday life.`,
};

// ============================================================
// RENDER HELPERS
// ============================================================
function addMessage(role, content, raw = false) {
  const chatArea = document.getElementById("chatArea");

  const msg = document.createElement("div");
  msg.className = `msg ${role}`;

  const label = document.createElement("div");
  label.className = "msg-label";
  label.textContent = role === "tutor" ? "TUTOR" : "YOU";

  const bubble = document.createElement("div");
  bubble.className = "msg-bubble";

  if (raw) {
    bubble.innerHTML = content;
  } else {
    bubble.innerHTML = content;
  }

  msg.appendChild(label);
  msg.appendChild(bubble);
  chatArea.appendChild(msg);
  chatArea.scrollTop = chatArea.scrollHeight;

  // Store in history
  state.messages.push({
    role: role === "tutor" ? "assistant" : "user",
    content: bubble.innerText || content.replace(/<[^>]*>/g, ""),
  });

  return bubble;
}

function showTyping() {
  const chatArea = document.getElementById("chatArea");
  const typing = document.createElement("div");
  typing.className = "msg tutor";
  typing.id = "typingIndicator";

  const label = document.createElement("div");
  label.className = "msg-label";
  label.textContent = "TUTOR";

  const indicator = document.createElement("div");
  indicator.className = "typing-indicator";
  indicator.innerHTML =
    '<div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>';

  typing.appendChild(label);
  typing.appendChild(indicator);
  chatArea.appendChild(typing);
  chatArea.scrollTop = chatArea.scrollHeight;
}

function removeTyping() {
  const t = document.getElementById("typingIndicator");
  if (t) t.remove();
}

// ============================================================
// API CALL
// ============================================================
async function callClaude(userMessage) {
  // Build messages array for API
  const apiMessages = state.messages.slice(-20).map((m) => ({
    role: m.role === "assistant" ? "assistant" : "user",
    content: m.content,
  }));

  // Add current user message
  apiMessages.push({ role: "user", content: userMessage });

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      system: state.systemPrompt,
      messages: apiMessages,
    }),
  });

  const data = await response.json();
  const text = data.content.map((b) => b.text || "").join("");
  return text;
}

// ============================================================
// SEND MESSAGE
// ============================================================
async function sendMessage() {
  const input = document.getElementById("userInput");
  const btn = document.getElementById("sendBtn");
  const text = input.value.trim();
  if (!text || state.isLoading) return;

  state.isLoading = true;
  btn.disabled = true;
  input.value = "";
  input.style.height = "auto";

  addMessage("user", text);
  showTyping();

  try {
    const response = await callClaude(text);
    removeTyping();

    // Add to state messages BEFORE addMessage (which also adds)
    // We need to handle this carefully
    const chatArea = document.getElementById("chatArea");
    const msg = document.createElement("div");
    msg.className = "msg tutor";

    const label = document.createElement("div");
    label.className = "msg-label";
    label.textContent = "TUTOR";

    const bubble = document.createElement("div");
    bubble.className = "msg-bubble";
    bubble.innerHTML = response;

    msg.appendChild(label);
    msg.appendChild(bubble);
    chatArea.appendChild(msg);
    chatArea.scrollTop = chatArea.scrollHeight;

    state.messages.push({ role: "assistant", content: bubble.innerText });

    // Update stats
    state.questionsAnswered++;
    document.getElementById("qAnswered").textContent = state.questionsAnswered;

    // Smart scoring: detect if answer was correct
    const lowerResp = response.toLowerCase();
    if (
      lowerResp.includes("correct") ||
      lowerResp.includes("well done") ||
      lowerResp.includes("excellent") ||
      lowerResp.includes("great job") ||
      lowerResp.includes("exactly right")
    ) {
      state.questionsCorrect++;
      state.score += 10;
      updateModuleScore(state.currentModule, 15);
    } else if (
      lowerResp.includes("not quite") ||
      lowerResp.includes("actually") ||
      lowerResp.includes("common mistake") ||
      lowerResp.includes("let me clarify")
    ) {
      updateReviewList();
    }

    updateUI();
  } catch (err) {
    removeTyping();
    addMessage(
      "tutor",
      `<p style="color: var(--danger)">Connection error. Please try again.</p>`,
    );
  }

  state.isLoading = false;
  btn.disabled = false;
  input.focus();
}

function quickSend(text) {
  document.getElementById("userInput").value = text;
  sendMessage();
}

function handleKey(e) {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
}

function autoResize(el) {
  el.style.height = "auto";
  el.style.height = Math.min(el.scrollHeight, 150) + "px";
}

// ============================================================
// MODULE / LESSON NAVIGATION
// ============================================================
function selectModule(idx) {
  // Update sidebar active state
  document.querySelectorAll(".module-item").forEach((el, i) => {
    el.classList.toggle("active", i === idx);
  });
  state.currentModule = idx;
}

function selectLesson(moduleIdx, lessonIdx) {
  selectModule(moduleIdx);
  state.currentLesson = lessonIdx;

  // Update lesson active states
  const allLessons = document.querySelectorAll(".module-lessons");
  allLessons.forEach((group, mi) => {
    group.querySelectorAll(".lesson-item").forEach((item, li) => {
      item.classList.remove("active");
      if (mi === moduleIdx && li === lessonIdx) {
        item.classList.add("active");
      }
    });
  });

  const lessonNames = [
    [
      "What is Probability?",
      "Sample Space and Events",
      "Basic Rules of Probability",
      "Module 1 Quiz",
    ],
    [
      "The Multiplication Principle",
      "Permutations",
      "Combinations",
      "Module 2 Quiz",
    ],
    [
      "Conditional Probability",
      "Independence",
      "Bayes' Theorem",
      "Module 3 Quiz",
    ],
    [
      "Discrete Random Variables",
      "Expected Value",
      "Variance and Standard Deviation",
      "Module 4 Quiz",
    ],
    [
      "Binomial Distribution",
      "Poisson Distribution",
      "Normal Distribution",
      "Module 5 Quiz",
    ],
    [
      "Law of Large Numbers",
      "Central Limit Theorem",
      "Markov Chains",
      "Final Assessment",
    ],
  ];

  const isQuiz = lessonIdx === 3;
  const name = lessonNames[moduleIdx][lessonIdx];

  if (isQuiz) {
    quickSend(
      `Start the ${name} for Module ${moduleIdx + 1}. Give me 4 questions to test my understanding of everything in this module.`,
    );
  } else {
    quickSend(
      `Teach me Lesson ${moduleIdx + 1}.${lessonIdx + 1}: ${name}. Start with the key concept, then give me a worked example, then check my understanding with a question.`,
    );
  }
}

// ============================================================
// STATS & UI
// ============================================================
function updateModuleScore(moduleIdx, pts) {
  state.moduleScores[moduleIdx] = Math.min(
    100,
    state.moduleScores[moduleIdx] + pts,
  );
  state.score += pts;
}

function updateReviewList() {
  const topics = [
    "Sample spaces",
    "Event probability",
    "Counting techniques",
    "Conditional probability",
    "Bayes' theorem",
    "Expected value",
  ];
  const topic = topics[Math.floor(Math.random() * topics.length)];
  if (!state.reviewTopics.includes(topic)) {
    state.reviewTopics.push(topic);
  }

  const list = document.getElementById("reviewList");
  list.innerHTML = state.reviewTopics
    .map((t) => `<div class="review-item">${t}</div>`)
    .join("");
}

function updateUI() {
  // Score
  document.getElementById("totalScore").textContent = state.score;

  // Accuracy
  if (state.questionsAnswered > 0) {
    const acc = Math.round(
      (state.questionsCorrect / state.questionsAnswered) * 100,
    );
    document.getElementById("accuracy").textContent = acc + "%";
  }

  // Course progress (based on module scores average)
  const avg = state.moduleScores.reduce((a, b) => a + b, 0) / 6;
  document.getElementById("courseProgress").style.width = avg + "%";
  document.getElementById("progressPct").textContent = Math.round(avg) + "%";

  // Topic bars
  const colors = [
    "var(--accent2)",
    "var(--accent3)",
    "var(--accent)",
    "var(--success)",
    "var(--warn)",
    "var(--danger)",
  ];
  for (let i = 1; i <= 6; i++) {
    const score = state.moduleScores[i - 1];
    document.getElementById(`m${i}bar`).style.width = score + "%";
    document.getElementById(`m${i}pct`).textContent = score + "%";
  }
}

// ============================================================
// WELCOME MESSAGE
// ============================================================
async function initWelcome() {
  showTyping();

  try {
    const welcome =
      await callClaude(`Greet the student warmly and introduce the Probability course.
    Explain: (1) what we'll cover across 6 modules from beginner to advanced, (2) how the adaptive tutoring works, (3) ask them ONE question about their current level and what they hope to learn.
    Keep it friendly, brief, and exciting. Use HTML formatting.`);

    removeTyping();

    const chatArea = document.getElementById("chatArea");
    const msg = document.createElement("div");
    msg.className = "msg tutor";
    const label = document.createElement("div");
    label.className = "msg-label";
    label.textContent = "TUTOR";
    const bubble = document.createElement("div");
    bubble.className = "msg-bubble";
    bubble.innerHTML = welcome;
    msg.appendChild(label);
    msg.appendChild(bubble);
    chatArea.appendChild(msg);
    chatArea.scrollTop = chatArea.scrollHeight;

    state.messages.push({ role: "assistant", content: bubble.innerText });
  } catch (err) {
    removeTyping();
    const chatArea = document.getElementById("chatArea");
    const msg = document.createElement("div");
    msg.className = "msg tutor";
    const label = document.createElement("div");
    label.className = "msg-label";
    label.textContent = "TUTOR";
    const bubble = document.createElement("div");
    bubble.className = "msg-bubble";
    bubble.innerHTML = `
      <div class="module-badge"><span class="dot"></span>Welcome to P(x) — Probability Mastery</div>
      <h2>Welcome to Your Probability Journey! 🎲</h2>
      <p>I'm your personal AI probability tutor. We'll go from <strong>absolute beginner</strong> to <strong>advanced</strong> across 6 carefully structured modules:</p>
      <ul>
        <li><strong>Module 1:</strong> Foundations — what probability even means</li>
        <li><strong>Module 2:</strong> Counting & Combinatorics — how to count possibilities</li>
        <li><strong>Module 3:</strong> Conditional Probability & Bayes' Theorem</li>
        <li><strong>Module 4:</strong> Random Variables & Expected Value</li>
        <li><strong>Module 5:</strong> Key Distributions (Binomial, Poisson, Normal)</li>
        <li><strong>Module 6:</strong> Advanced — Law of Large Numbers, CLT, Markov Chains</li>
      </ul>
      <div class="divider"></div>
      <p>I adapt to <em>you</em> — if something's unclear, I'll slow down and simplify. If you're flying through, I'll challenge you with harder problems.</p>
      <div class="question-box">
        <div class="q-label">🎯 Before we begin</div>
        <p>What's your current experience with probability? Are you a complete beginner, or have you seen some of this before? And is there a particular application you're excited about (games, medicine, finance, AI...)?</p>
      </div>`;
    msg.appendChild(label);
    msg.appendChild(bubble);
    chatArea.appendChild(msg);
    chatArea.scrollTop = chatArea.scrollHeight;
    state.messages.push({ role: "assistant", content: bubble.innerText });
  }
}

// Start the app
initWelcome();
