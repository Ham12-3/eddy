const get = (id) => document.getElementById(id);
const firstChoices = [...document.querySelectorAll("[data-first]")];
const lastChoices = [...document.querySelectorAll("[data-answer]")];
let stage = 0;
let first = null;

function drawBar(id, label, divisions, pieces, extra = 0) {
  const bar = get("bar-" + id);
  get("label-" + id).textContent = label;
  bar.style.setProperty("--division", 100 / divisions + "%");
  bar.style.setProperty("--filled", (100 * pieces) / divisions + "%");
  bar.style.setProperty("--extra", (100 * extra) / divisions + "%");
}
function board(label, note, description) {
  get("stage-label").textContent = label;
  get("diagram-note").textContent = note;
  get("diagram").setAttribute("aria-label", description);
}
function working(title, text) {
  get("step-title").textContent = title;
  get("step-text").textContent = text;
}
function showStage(index) {
  stage = index;
  get("answer-entry").hidden = stage !== 0;
  get("working").hidden = stage === 0 || stage === 4;
  get("transfer").hidden = stage !== 4;
  document.querySelector(".sum").textContent = stage === 4 ? "½ + ⅛?" : "½ + ¼?";
  get("diagram").dataset.stage = String(stage);
  get("next").textContent = stage === 3 ? "Try another question" : "Next step";
  if (stage === 0 || stage === 4) {
    const divisions = stage === 0 ? 4 : 8;
    drawBar("a", "½", 2, 1);
    drawBar("b", stage === 0 ? "¼" : "⅛", divisions, 1);
    board(
      "The question",
      "Both strips are one whole.",
      "Half of the upper bar is filled. One of " + divisions + " pieces is filled below.",
    );
  } else if (stage === 1) {
    drawBar("a", "½", 2, 1);
    if (first === "3/4") {
      working(
        "Yes, three quarters.",
        "Your answer is bigger than one half, as it should be. Let’s see exactly where the extra quarter fits.",
      );
      drawBar("b", "¾", 4, 3);
      board(
        "Size check",
        "Three quarters reaches past halfway.",
        "The upper bar shows half. The lower bar shows three quarters.",
      );
    } else {
      const pieces = first === "1/6" ? 1 : 2;
      working(
        "Check the size.",
        (first ? "You chose " : "Suppose you wrote ") +
          pieces +
          "/6. That is smaller than the half you started with. Adding a quarter should make the answer bigger.",
      );
      drawBar("b", pieces + "/6", 6, pieces);
      board(
        "Size check",
        "The lower strip stops short of halfway.",
        "Half is shaded above. Below, " + pieces + " of six pieces are shaded.",
      );
    }
  } else if (stage === 2) {
    working(
      "Give the pieces the same size.",
      "Split each half into two. The shaded length stays the same, but now you can count it in quarters.",
    );
    drawBar("a", "½", 2, 1);
    drawBar("b", "2/4", 4, 2);
    board(
      "Equivalent fractions",
      "One half covers exactly two quarters.",
      "One of two and two of four pieces cover the same length.",
    );
  } else {
    working(
      "Add one more quarter.",
      "Two quarters plus one quarter makes three. The bottom number stays four because the pieces are still quarters.",
    );
    drawBar("a", "2/4", 4, 2);
    drawBar("b", "3/4", 4, 2, 1);
    board(
      "The answer",
      "The gold piece is the quarter you added.",
      "Two green quarters and one gold quarter together cover three quarters.",
    );
  }
}
function begin(answer) {
  first = answer;
  showStage(1);
  get("next").focus({ preventScroll: true });
}
firstChoices.forEach((button) =>
  button.addEventListener("click", () => begin(button.dataset.first)),
);
get("skip-answer").addEventListener("click", () => begin(null));
get("back").addEventListener("click", () => {
  showStage(stage - 1);
  if (stage === 0) firstChoices[0].focus({ preventScroll: true });
});
get("next").addEventListener("click", () => {
  showStage(stage + 1);
  if (stage === 4) lastChoices[0].focus({ preventScroll: true });
});
lastChoices.forEach((button) =>
  button.addEventListener("click", () => {
    lastChoices.forEach((choice) => choice.setAttribute("aria-pressed", String(choice === button)));
    const answer = button.dataset.answer;
    if (answer === "5/8") {
      get("feedback").textContent = "Yes. Four eighths plus one eighth makes five eighths.";
      drawBar("a", "4/8", 8, 4);
      drawBar("b", "5/8", 8, 4, 1);
      board(
        "The answer",
        "Count four green pieces and one gold piece.",
        "Four eighths and one more eighth fill five eighths of the lower bar.",
      );
    } else {
      showStage(4);
      get("feedback").textContent =
        answer === "2/10"
          ? "That adds the tops and bottoms. How many eighths cover one half?"
          : "Three eighths is smaller than a half. Start at four eighths and add one more.";
    }
  }),
);
get("restart").addEventListener("click", () => {
  first = null;
  get("feedback").textContent = "";
  lastChoices.forEach((choice) => choice.removeAttribute("aria-pressed"));
  showStage(0);
  firstChoices[0].focus({ preventScroll: true });
});
document.querySelectorAll(".topic").forEach((topic) =>
  topic.addEventListener("toggle", () => {
    topic.querySelector(".open-example").textContent = topic.open ? "Hide working" : "Show working";
  }),
);

const header = get("site-header");
const menus = [...header.querySelectorAll("details")];
function closeMenus(event) {
  for (const menu of menus) {
    if (!menu.open) continue;
    if (event.type === "keydown") {
      if (event.key !== "Escape") continue;
      menu.querySelector("summary").focus();
    } else if (menu.contains(event.target) && !event.target.closest("a")) continue;
    menu.open = false;
  }
}
document.addEventListener("click", closeMenus);
document.addEventListener("keydown", closeMenus);
document.addEventListener("focusin", (event) => {
  for (const menu of menus) if (!menu.contains(event.target)) menu.open = false;
});
const hero = document.querySelector(".hero");
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
let scheduled = false;
function updateScroll() {
  scheduled = false;
  header.classList.toggle("scrolled", window.scrollY > 28);
  if (!reduce.matches && window.scrollY <= hero.offsetHeight) {
    hero.style.setProperty("--drift", Math.min(window.scrollY * 0.13, 65) + "px");
  }
}
window.addEventListener(
  "scroll",
  () => {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(updateScroll);
    }
  },
  { passive: true },
);
updateScroll();
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("entered");
        observer.unobserve(entry.target);
      }
    },
    { threshold: 0.12 },
  );
  document
    .querySelectorAll(".atlas-intro,.return-copy,.footer-identity")
    .forEach((el) => observer.observe(el));
}
showStage(0);
