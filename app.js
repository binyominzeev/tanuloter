"use strict";

const main = document.querySelector("#main");
const unitList = document.querySelector("#unit-list");
const notice = document.querySelector("#notice");
const storageKey = "tanuloter-progress-v1";
const currentUnitKey = "tanuloter-current-unit-v1";
let markdown;
let units = [];
let errors = [];
let progress = {};
let currentUnit = null;
let page = 0;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(text, className, action) {
  const node = element("button", className, text);
  node.type = "button";
  node.addEventListener("click", action);
  return node;
}

function showError(message) {
  notice.textContent = message;
  notice.hidden = false;
}

function save() {
  try {
    if (currentUnit) unitState().currentPage = page;
    localStorage.setItem(storageKey, JSON.stringify(progress));
    if (currentUnit) localStorage.setItem(currentUnitKey, currentUnit.id);
  } catch (error) {
    showError(`Nem sikerült helyben menteni a haladást: ${error.message}`);
  }
}

function validate(unit) {
  const string = (value) => typeof value === "string" && value.trim().length > 0;
  const identifier = (value) => string(value) && !["__proto__", "constructor", "prototype"].includes(value);
  const strings = (value) => Array.isArray(value) && value.length > 0 && value.every(string);
  if (!unit || typeof unit !== "object" || !identifier(unit.id) || !string(unit.title) ||
      !Array.isArray(unit.sections) || !unit.sections.length) {
    throw new Error("Az id, title és a nem üres sections megadása kötelező.");
  }
  if (unit.subtitle !== undefined && typeof unit.subtitle !== "string") throw new Error("A subtitle csak szöveg lehet.");
  if (unit.estimated_minutes !== undefined && (!Number.isFinite(unit.estimated_minutes) || unit.estimated_minutes <= 0)) throw new Error("Az estimated_minutes pozitív szám legyen.");
  if (unit.objectives !== undefined && !strings(unit.objectives)) throw new Error("Az objectives nem üres szövegek listája legyen.");
  unit.sections.forEach((section, index) => {
    const invalid = () => { throw new Error(`Hibás vagy ismeretlen tartalom a(z) ${index + 1}. részben.`); };
    if (!section || typeof section !== "object") invalid();
    switch (section.type) {
      case "lesson":
        if (!string(section.title) || !string(section.content)) invalid();
        break;
      case "example":
        if (!string(section.title) || !Array.isArray(section.items) || !section.items.length ||
            !section.items.every((item) => item && string(item.weak) && string(item.strong))) invalid();
        break;
      case "question":
        if (!string(section.question) || !strings(section.options) || section.options.length < 2 ||
            !Number.isInteger(section.correct) || section.correct < 0 || section.correct >= section.options.length ||
            !string(section.explanation)) invalid();
        break;
      case "exercise":
        if (!string(section.title) || !string(section.instruction) || !Array.isArray(section.fields) ||
            !section.fields.length || !section.fields.every((field) => field && identifier(field.id) && string(field.label) &&
            ["text", "textarea"].includes(field.type)) ||
            new Set(section.fields.map((field) => field.id)).size !== section.fields.length) invalid();
        break;
      case "reflection":
        if (!string(section.title) || !strings(section.questions)) invalid();
        break;
      default: invalid();
    }
  });
  const criteria = unit.completion_criteria || {};
  const questionCount = unit.sections.filter((section) => section.type === "question").length;
  if (typeof criteria !== "object" || Array.isArray(criteria) ||
      (criteria.quiz_min_score !== undefined && (!Number.isInteger(criteria.quiz_min_score) ||
       criteria.quiz_min_score < 0 || criteria.quiz_min_score > questionCount)) ||
      ["exercise_required", "reflection_required"].some((key) => criteria[key] !== undefined && typeof criteria[key] !== "boolean")) {
    throw new Error("Hibás completion_criteria.");
  }
  if (criteria.exercise_required && !unit.sections.some((section) => section.type === "exercise") ||
      criteria.reflection_required && !unit.sections.some((section) => section.type === "reflection")) {
    throw new Error("A kötelező feladathoz vagy önreflexióhoz hiányzik a megfelelő rész.");
  }
  return unit;
}

function unitState() {
  if (!progress[currentUnit.id] || typeof progress[currentUnit.id] !== "object") {
    progress[currentUnit.id] = { reached: 0, answers: {} };
  }
  const state = progress[currentUnit.id];
  if (!state.answers || typeof state.answers !== "object") state.answers = {};
  if (!Number.isInteger(state.reached) || state.reached < 0) state.reached = 0;
  state.reached = Math.min(state.reached, currentUnit.sections.length + 1);
  return state;
}

function answerFor(index) {
  const answers = unitState().answers;
  if (!answers[index] || typeof answers[index] !== "object") answers[index] = {};
  return answers[index];
}

function allFilled(values) {
  return values.every((value) => typeof value === "string" && value.trim().length > 0);
}

function sectionReady(section, index) {
  const answer = answerFor(index);
  const criteria = currentUnit.completion_criteria || {};
  if (section.type === "question") return answer.checked === true && Number.isInteger(answer.selected);
  if (section.type === "exercise" && criteria.exercise_required) {
    return allFilled(section.fields.map((field) => answer[field.id]));
  }
  if (section.type === "reflection" && criteria.reflection_required) {
    return allFilled(section.questions.map((_, i) => answer[i]));
  }
  return true;
}

function result() {
  let score = 0;
  let questions = 0;
  let answered = 0;
  let exercisesComplete = true;
  let reflectionsComplete = true;
  currentUnit.sections.forEach((section, index) => {
    const answer = answerFor(index);
    if (section.type === "question") {
      questions++;
      if (answer.checked) answered++;
      if (answer.checked && answer.selected === section.correct) score++;
    }
    if (section.type === "exercise") exercisesComplete &&= allFilled(section.fields.map((field) => answer[field.id]));
    if (section.type === "reflection") reflectionsComplete &&= allFilled(section.questions.map((_, i) => answer[i]));
  });
  const criteria = currentUnit.completion_criteria || {};
  return { score, questions, exercisesComplete, reflectionsComplete,
    passed: answered === questions && score >= (criteria.quiz_min_score || 0) &&
      (!criteria.exercise_required || exercisesComplete) &&
      (!criteria.reflection_required || reflectionsComplete) &&
      unitState().reached >= currentUnit.sections.length + 1 };
}

function sectionTitle(section, index) {
  return section.title || (section.type === "question" ? `Kérdés ${currentUnit.sections.slice(0, index + 1).filter((s) => s.type === "question").length}` : `Rész ${index + 1}`);
}

function selectUnit(unit) {
  currentUnit = unit;
  page = 0;
  save();
  render();
}

function go(target) {
  const state = unitState();
  page = target;
  state.reached = Math.max(state.reached, page);
  save();
  render();
  main.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderUnits() {
  unitList.replaceChildren();
  document.querySelector("#unit-count").textContent = units.length;
  units.forEach((unit, index) => {
    const item = button("", `unit-button${unit === currentUnit ? " active" : ""}`, () => selectUnit(unit));
    item.append(element("span", "unit-number", String(index + 1).padStart(2, "0")));
    const details = element("span", "unit-name", unit.title);
    details.append(element("span", "unit-meta", unit.estimated_minutes ? `${unit.estimated_minutes} perc · Tanegység` : "Tanegység"));
    item.append(details);
    if (unit === currentUnit) item.setAttribute("aria-current", "true");
    unitList.append(item);
  });
}

function renderNavigation(container) {
  const nav = element("nav", "section-nav");
  nav.setAttribute("aria-label", "A tanegység részei");
  nav.append(element("div", "nav-title", "A TANEGYSÉG RÉSZEI"));
  const pages = ["Áttekintés", ...currentUnit.sections.map(sectionTitle), "Összegzés"];
  pages.forEach((title, index) => {
    const item = button("", `section-button${page === index ? " active" : ""}`, () => go(index));
    item.disabled = index > unitState().reached;
    if (page === index) item.setAttribute("aria-current", "step");
    item.append(element("span", "step-marker", index < unitState().reached ? "✓" : String(index + 1)), element("span", "section-label", title));
    nav.append(item);
  });
  container.append(nav);
}

function kicker(card, icon, text) {
  const row = element("div", "card-kicker");
  row.append(element("span", "kicker-icon", icon), document.createTextNode(text));
  card.append(row);
}

function footer(card, nextLabel, canContinue = true, nextTarget = page + 1) {
  const row = element("div", "card-footer");
  row.append(element("span", "footer-note", "A válaszaidat automatikusan mentjük."));
  const actions = element("div", "footer-actions");
  if (page > 0) actions.append(button("←  Vissza", "button button-secondary", () => go(page - 1)));
  if (nextLabel) {
    const next = button(`${nextLabel}  →`, "button button-primary", () => go(nextTarget));
    next.disabled = !canContinue;
    next.id = "next-button";
    actions.append(next);
  }
  row.append(actions);
  card.append(row);
}

function renderOverview(card) {
  kicker(card, "✳", "ÜDVÖZÖLLEK A TANEGYSÉGBEN");
  card.append(element("h2", "", "Kezdjük az alapoknál."));
  card.append(element("p", "lead", "Haladj lépésről lépésre: olvasd el a magyarázatokat, gondold végig a példákat, majd próbáld ki a tanultakat."));
  if (currentUnit.subtitle) card.append(element("div", "intro-accent", currentUnit.subtitle));
  if (currentUnit.objectives?.length) {
    card.append(element("div", "objectives-title", "AMIT EBBEN A TANEGYSÉGBEN ELSAJÁTÍTHATSZ"));
    const list = element("ul", "objective-list");
    currentUnit.objectives.forEach((objective) => {
      const item = element("li");
      item.append(element("span", "check", "✓"), element("span", "", objective));
      list.append(item);
    });
    card.append(list);
  }
  const reached = unitState().reached;
  footer(card, reached ? "Folytatás" : "Kezdjünk bele", true, reached || 1);
}

function renderQuestion(card, section, index) {
  const answer = answerFor(index);
  kicker(card, "?", "TUDÁSPRÓBA");
  card.append(element("h2", "", section.question), element("p", "hint", "Válaszd ki az egyetlen helyes választ."));
  const choices = element("div", "choices");
  section.options.forEach((option, optionIndex) => {
    const label = element("label", "choice");
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "answer";
    input.value = optionIndex;
    input.checked = answer.selected === optionIndex;
    input.addEventListener("change", () => {
      answer.selected = optionIndex;
      answer.checked = false;
      save();
      render();
    });
    label.append(input, element("span", "", option));
    choices.append(label);
  });
  card.append(choices);
  if (answer.checked) {
    const correct = answer.selected === section.correct;
    const feedback = element("div", `feedback${correct ? " correct" : ""}`);
    feedback.setAttribute("role", "status");
    feedback.append(element("strong", "", correct ? "Helyes válasz!" : "Ez most nem a helyes válasz. Próbáld újra!"),
      element("p", "", section.explanation));
    card.append(feedback);
  }
  const checkButton = button(answer.checked ? "Válasz újraellenőrzése" : "Válasz ellenőrzése", "button button-secondary", () => {
    answer.checked = true;
    answer.attempts = (Number.isInteger(answer.attempts) ? answer.attempts : 0) + 1;
    save();
    render();
  });
  checkButton.disabled = !Number.isInteger(answer.selected);
  checkButton.style.marginTop = "18px";
  card.append(checkButton);
}

function addField(card, labelText, type, value, onInput) {
  const label = element("label", "field", labelText);
  const input = document.createElement(type === "textarea" ? "textarea" : "input");
  if (type !== "textarea") input.type = "text";
  input.spellcheck = false;
  input.value = typeof value === "string" ? value : "";
  input.addEventListener("input", () => {
    onInput(input.value);
    save();
    const next = document.querySelector("#next-button");
    if (next) next.disabled = !sectionReady(currentUnit.sections[page - 1], page - 1);
  });
  label.append(input);
  card.append(label);
}

function addCopyAnswers(card, section, answer) {
  const status = element("p", "hint");
  status.setAttribute("role", "status");
  const copy = button("Kérdések és válaszok másolása JSON-ként", "button button-secondary", async () => {
    const pairs = section.type === "exercise"
      ? section.fields.map((field) => ({ question: field.label, answer: typeof answer[field.id] === "string" ? answer[field.id] : "" }))
      : section.questions.map((question, i) => ({ question, answer: typeof answer[i] === "string" ? answer[i] : "" }));
    const data = {
      unit: currentUnit.title,
      section: section.title,
      ...(section.type === "exercise" ? { instruction: section.instruction } : {}),
      questions_and_answers: pairs,
    };
    copy.disabled = true;
    status.textContent = "";
    try {
      if (!navigator.clipboard?.writeText) throw new Error("A vágólap nem érhető el.");
      await navigator.clipboard.writeText(JSON.stringify(data, null, 2));
      status.textContent = "A JSON a vágólapra került.";
    } catch (error) {
      status.textContent = `Nem sikerült a vágólapra másolni: ${error.message}`;
    } finally {
      copy.disabled = false;
    }
  });
  copy.style.marginTop = "18px";
  card.append(copy, status);
}

function renderSection(card, section, index) {
  const answer = answerFor(index);
  if (section.type === "question") {
    renderQuestion(card, section, index);
  } else if (section.type === "lesson") {
    kicker(card, "✦", "ELMÉLET");
    card.append(element("h2", "", section.title), element("p", "body-copy", section.content));
  } else if (section.type === "example") {
    kicker(card, "✧", "NÉZZÜNK EGY PÉLDÁT");
    card.append(element("h2", "", section.title));
    section.items.forEach((item) => {
      const example = element("div", "example");
      const weak = element("div", "example-row");
      weak.append(element("span", "example-label", "Kevésbé konkrét"), document.createTextNode(item.weak));
      const strong = element("div", "example-row");
      strong.append(element("span", "example-label", "Konkrétabb megfogalmazás"), document.createTextNode(item.strong));
      example.append(weak, strong);
      card.append(example);
    });
  } else if (section.type === "exercise") {
    kicker(card, "✎", "GYAKORLATI FELADAT");
    card.append(element("h2", "", section.title), element("p", "lead", section.instruction),
      element("p", "hint", "A válaszaidat csak te látod. Ez a feladat önálló gyakorlás, nem automatikusan értékelt."));
    section.fields.forEach((field) => addField(card, field.label, field.type, answer[field.id], (value) => { answer[field.id] = value; }));
    addCopyAnswers(card, section, answer);
  } else if (section.type === "reflection") {
    kicker(card, "✧", "ÖNREFLEXIÓ");
    card.append(element("h2", "", section.title), element("p", "hint", "Szánj egy kis időt a kérdésekre. A gondolataid csak ezen az eszközön maradnak."));
    section.questions.forEach((question, i) => addField(card, question, "textarea", answer[i], (value) => { answer[i] = value; }));
    addCopyAnswers(card, section, answer);
  }
  if ((section.type === "exercise" && currentUnit.completion_criteria?.exercise_required) ||
      (section.type === "reflection" && currentUnit.completion_criteria?.reflection_required)) {
    card.append(element("p", "hint", "A továbblépéshez minden mezőt tölts ki."));
  }
  if (section.type === "question") card.append(element("p", "hint", "A továbblépéshez ellenőrizd a válaszodat. Később is visszatérhetsz javítani."));
  footer(card, index === currentUnit.sections.length - 1 ? "Összegzés" : "Tovább", sectionReady(section, index));
}

function renderSavedQuestions(card) {
  const state = unitState();
  if (!Array.isArray(state.savedQuestions)) state.savedQuestions = [];
  const section = element("section", "saved-questions");
  section.append(element("h3", "", "Saját kérdések és válaszok"),
    element("p", "hint", "Ide bemásolhatod a tananyaghoz kapcsolódó beszélgetéseidet. A mentett válaszokat a kérdésre kattintva nyithatod meg."));

  const list = element("div", "saved-question-list");
  state.savedQuestions.forEach((entry, index) => {
    const item = element("div", "saved-question");
    const details = element("details");
    const answer = element("div", "saved-answer");
    answer.innerHTML = markdown.render(entry.answer);
    details.append(element("summary", "", entry.question), answer);
    const remove = button("Törlés", "button button-secondary", () => {
      if (!window.confirm("Biztosan törlöd ezt a kérdés–válasz párt?")) return;
      state.savedQuestions.splice(index, 1);
      save();
      render();
    });
    remove.setAttribute("aria-label", `Kérdés törlése: ${entry.question}`);
    item.append(details, remove);
    list.append(item);
  });
  if (!state.savedQuestions.length) list.append(element("p", "hint", "Még nincs elmentett kérdés."));
  section.append(list);

  const form = element("form", "saved-question-form");
  const questionLabel = element("label", "field", "Kérdés");
  const question = element("textarea");
  question.required = true;
  question.spellcheck = false;
  questionLabel.append(question);
  const answerLabel = element("label", "field", "Válasz");
  const answer = element("textarea");
  answer.required = true;
  answer.spellcheck = false;
  answerLabel.append(answer);
  const submit = element("button", "button button-primary", "Kérdés és válasz hozzáadása");
  submit.type = "submit";
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!question.value.trim() || !answer.value.trim()) {
      const empty = !question.value.trim() ? question : answer;
      empty.setCustomValidity("Kérlek, töltsd ki ezt a mezőt.");
      empty.reportValidity();
      return;
    }
    state.savedQuestions.push({ question: question.value, answer: answer.value });
    save();
    render();
  });
  [question, answer].forEach((input) => input.addEventListener("input", () => input.setCustomValidity("")));
  form.append(questionLabel, answerLabel, submit);
  section.append(form);
  card.append(section);
}

function renderSummary(card) {
  const summary = result();
  const criteria = currentUnit.completion_criteria || {};
  kicker(card, summary.passed ? "✓" : "✦", "ÖSSZEGZÉS");
  card.append(element("h2", "", summary.passed ? "Szép munka, végigértél!" : "Még egy kis gyakorlás."));
  card.append(element("p", "lead", summary.passed ? "Teljesítetted a tanegység feltételeit. Bármelyik részhez visszatérhetsz ismételni." :
    "Nézd át az eredményedet, és térj vissza a korábbi részekhez, ahol javítani szeretnél."));
  const list = element("div", "summary-list");
  if (summary.questions) {
    const passed = summary.score >= (criteria.quiz_min_score || 0);
    list.append(element("div", `summary-item${passed ? "" : " missing"}`, `Tudáspróba: ${summary.score} / ${summary.questions} helyes válasz${criteria.quiz_min_score !== undefined ? ` · szükséges: ${criteria.quiz_min_score}` : ""}`));
  }
  if (criteria.exercise_required) list.append(element("div", `summary-item${summary.exercisesComplete ? "" : " missing"}`, `Gyakorlati feladat: ${summary.exercisesComplete ? "kitöltve" : "még nincs kitöltve"}`));
  if (criteria.reflection_required) list.append(element("div", `summary-item${summary.reflectionsComplete ? "" : " missing"}`, `Önreflexió: ${summary.reflectionsComplete ? "kitöltve" : "még nincs kitöltve"}`));
  card.append(list);
  renderSavedQuestions(card);
  if (currentUnit.next_unit) {
    const next = units.find((unit) => unit.id === currentUnit.next_unit);
    if (next && summary.passed) card.append(button("Következő tanegység →", "button button-primary", () => selectUnit(next)));
    else if (!next) card.append(element("p", "hint", "A következő tanegység még nem érhető el."));
  }
  footer(card, null);
}

function render() {
  renderUnits();
  main.replaceChildren();
  if (errors.length) {
    const box = element("div", "errors");
    box.append(element("strong", "", "Néhány tananyag nem tölthető be:"));
    const list = element("ul");
    errors.forEach((error) => list.append(element("li", "", error)));
    box.append(list);
    main.append(box);
  }
  if (!currentUnit) {
    main.append(element("h1", "", "Még nincs elérhető tananyag"), element("p", "lead", "Másolj egy érvényes JSON-tananyagot az alkalmazás mappájába, majd frissítsd az oldalt."));
    return;
  }
  document.querySelector("#top-title").textContent = currentUnit.title;
  main.append(element("div", "eyebrow", "A SAJÁT TANULÁSI UTAD"));
  const head = element("div", "page-head");
  const title = element("div");
  title.append(element("h1", "", currentUnit.title));
  if (currentUnit.subtitle) title.append(element("p", "subtitle", currentUnit.subtitle));
  head.append(title);
  if (currentUnit.estimated_minutes) head.append(element("div", "time-pill", `◷  Kb. ${currentUnit.estimated_minutes} perc`));
  main.append(head);
  const completed = Math.min(Math.max(unitState().reached - 1, 0), currentUnit.sections.length);
  const percent = Math.round(completed / currentUnit.sections.length * 100);
  const progressCard = element("div", "progress-card");
  const copy = element("div", "progress-copy");
  copy.append(element("strong", "", "A haladásod"), element("span", "", `${completed} / ${currentUnit.sections.length} rész bejárva`));
  const track = element("div", "progress-track");
  track.setAttribute("role", "progressbar");
  track.setAttribute("aria-label", "Bejárt részek");
  track.setAttribute("aria-valuemin", "0");
  track.setAttribute("aria-valuemax", "100");
  track.setAttribute("aria-valuenow", String(percent));
  const fill = element("div", "progress-fill");
  fill.style.width = `${percent}%`;
  track.append(fill);
  progressCard.append(copy, track, element("span", "progress-percent", `${percent}%`));
  main.append(progressCard);
  const layout = element("div", "learning-layout");
  renderNavigation(layout);
  const card = element("article", "content-card");
  if (page === 0) renderOverview(card);
  else if (page <= currentUnit.sections.length) renderSection(card, currentUnit.sections[page - 1], page - 1);
  else renderSummary(card);
  layout.append(card);
  main.append(layout);
}

async function init() {
  if (typeof window.markdownit !== "function") {
    main.replaceChildren(element("h1", "", "Nem sikerült betölteni az alkalmazást"),
      element("p", "lead", "Hiányzik a Markdown-megjelenítő. Telepítsd a függőségeket az npm install paranccsal, majd indítsd újra az alkalmazást."));
    return;
  }
  markdown = window.markdownit({ html: false, breaks: true });
  let savedUnitId;
  try {
    const stored = localStorage.getItem(storageKey);
    if (stored) {
      progress = JSON.parse(stored);
      if (!progress || typeof progress !== "object" || Array.isArray(progress)) throw new Error("Érvénytelen mentési formátum.");
    }
    savedUnitId = localStorage.getItem(currentUnitKey);
  } catch (error) {
    progress = {};
    showError(`A mentett haladás nem olvasható: ${error.message}. Az új mentések felülírhatják.`);
  }
  try {
    const response = await fetch("/api/units");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const files = await response.json();
    const ids = new Set();
    files.forEach((file) => {
      try {
        if (file.error) throw new Error(file.error);
        const unit = validate(file.data);
        if (ids.has(unit.id)) throw new Error(`Ismétlődő tanegység-azonosító: ${unit.id}`);
        ids.add(unit.id);
        units.push(unit);
      } catch (error) {
        errors.push(`${file.name}: ${error.message}`);
      }
    });
    currentUnit = units.find((unit) => unit.id === savedUnitId) || units[0] || null;
    if (currentUnit) {
      const state = unitState();
      page = Number.isInteger(state.currentPage) && state.currentPage >= 0 && state.currentPage <= state.reached
        ? state.currentPage : state.reached;
    }
    render();
  } catch (error) {
    main.replaceChildren(element("h1", "", "Nem sikerült betölteni a tananyagokat"), element("p", "lead", `Ellenőrizd, hogy fut-e a helyi szerver, majd frissítsd az oldalt. Részletek: ${error.message}`));
  }
}

init();
