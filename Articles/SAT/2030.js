const bands = [
  "I LOVE NICE",
  "200–360, Easy",
  "370–410, Easy",
  "420–480, Easy",
  "490–540, Medium",
  "550–600, Medium",
  "610–670, Hard",
  "680–800, Hard"
]; // https://satsuite.collegeboard.org/media/pdf/skills-insight-digital-sat-suite.pdf

const copy = async txt => {
  try {
    await navigator.clipboard.writeText(txt);
  } catch (e) {
    // old fallback method, for HUAWEI
    try {
      const ta = document.createElement('textarea');
      ta.value = txt;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (err) {
      alert('Copy failed: ' + (err && err.message ? err.message : err));
    }
  }
}

// modal controls
const output = document.getElementById("printable-question-set");
const addBtn = document.getElementById('add-filters-btn');
const applyBtn = document.getElementById('apply-filters-btn');
const modal = document.getElementById('filter-modal');
const backdrop = document.getElementById('filter-backdrop');
const saveBtn = document.getElementById('save-filters');
const resetBtn = document.getElementById('reset-filters');
const toggleButtons = document.querySelectorAll('.toggle-group');
const filterSummary = document.getElementById('filter-summary');

function openModal() {
  modal.setAttribute('aria-hidden', 'false');
  // focus first checkbox
  const first = modal.querySelector('input[type="checkbox"]');
  if (first) first.focus();
}
function closeModal() {
  modal.setAttribute('aria-hidden', 'true');
}

addBtn.addEventListener('click', openModal);
backdrop.addEventListener('click', closeModal);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
});
saveBtn.addEventListener('click', () => {
  closeModal();
});

// Toggle select all / clear selection for each group
toggleButtons.forEach(btn => {
  btn.addEventListener('click', (ev) => {
    const group = btn.dataset.group;
    const checks = modal.querySelectorAll(`input[type="checkbox"][data-group="${group}"]`);
    const anyUnchecked = Array.from(checks).some(c => !c.checked);
    checks.forEach(c => c.checked = anyUnchecked); // if any unchecked => set all checked; else uncheck all
    btn.textContent = anyUnchecked ? 'Clear selection / select all' : 'Clear selection / select all';
  });
});

// Reset filters -> check all
resetBtn.addEventListener('click', (ev) => {
  modal.querySelectorAll('input[type="checkbox"]').forEach(c => c.checked = true);
});

// Extract selected values
function getSelectedValues(group) {
  return Array.from(document.querySelectorAll(`input[type="checkbox"][data-group="${group}"]:checked`))
    .map(i => i.value);
}

// The main filter function
applyBtn.onclick = function applyFilter() {
  const selectedDomains = getSelectedValues('domain');
  const selectedDifficulties = getSelectedValues('difficulty').map(str => Number(str));
  const selectedSkills = getSelectedValues('skill');

  output.innerHTML = "";
  let visibleCount = 0;
  for (const q of bank) {
    let extID = q.externalid;
    let info = getQuestions.find(q => q.external_id === extID);

    const activeOk = document.getElementById("chk-active").checked ? !readingLiveItems.includes(extID) : true;
    const domainOk = selectedDomains.length === 0 ? false : selectedDomains.includes(info.primary_class_cd);
    const skillOk = selectedSkills.length === 0 ? false : selectedSkills.includes(info.skill_cd);
    const difficultyOk = selectedDifficulties.length === 0 ? false : selectedDifficulties.includes(info.score_band_range_cd);

    if (activeOk && domainOk && skillOk && difficultyOk) {
      let question = document.createElement("div");
      question.className = "question-info"

      let header = document.createElement("div");
      header.className = "question-detail-info";
      header.innerHTML = `<div>Score Band: ${info.score_band_range_cd} (${bands[info.score_band_range_cd]})</div><div>Domain: ${info.primary_class_cd_desc} (${info.primary_class_cd})</div><div>Skill: ${info.skill_desc} (${info.skill_cd})</div><div class="monospace">Question ID: ${info.questionId}</div><div class="monospace">External ID: ${extID}</div><div class="monospace">Created: ${info.createDate}, ${new Date(info.createDate)}</div><div class="monospace">Updated: ${info.updateDate}, ${new Date(info.createDate)}</div>`;
      header.onclick = () => copy(info.questionId);
      question.appendChild(header);

      let content = document.createElement("div");
      content.className = "question-content";
      content.onclick = () => copy([...content.childNodes].map(node => node.textContent).join("\n\n").replace("______blank", "______"));

      content.insertAdjacentHTML("beforeend", q.stimulus);
      content.insertAdjacentHTML("beforeend", q.stem);

      // content.insertAdjacentHTML("beforeend", q.answerOptions.map((option, i) => `${String.fromCharCode(65 + i)}. ${option.content}`).join(""));
      // https://www.doubao.com/chat/38457292878114818
      content.insertAdjacentHTML("beforeend", `<div class="answer-choices">${q.answerOptions.map((option, i) => `<div class="answer-choice">
<span class="answer-choice-letter">${String.fromCharCode(65 + i)}</span><span class="answer-dot">. </span><span class="answer-choice-content">${option.content}</span>
</div>`).join("")
        }</div>`);

      question.appendChild(content);

      let answer = document.createElement("div");
      answer.className = "correct-answer";
      answer.innerHTML = `<h6>Correct Answer:</h6><p>${q.correct_answer}</p>`;
      question.appendChild(answer);

      let rationale = document.createElement("div");
      rationale.className = "rationale";
      rationale.innerHTML = `<h6>Rationale</h6>${q.rationale}`;
      rationale.onclick = () => copy([rationale.children[1], rationale.children[2]].map(p => p.textContent).join("\n\n"));
      question.appendChild(rationale);

      output.appendChild(question);
      ++visibleCount;
    }
  }

  // Update summary text
  const total = bank.length;
  filterSummary.textContent = visibleCount === total ? `Showing all questions (${total})` : `Showing ${visibleCount} of ${total} questions`;
}