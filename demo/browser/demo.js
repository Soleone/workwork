const byId = (id) => document.getElementById(id);
const report = JSON.parse(byId("fixture-report").textContent);
const reportToggle = byId("report-toggle");

function showReport(show) {
  reportToggle.setAttribute("aria-pressed", String(show));
  byId("plan").hidden = show;
  byId("run-report").hidden = !show;
}

const buttons = report.queue.map(({ title, attention, kind }, index) => {
  const item = document.createElement("li");
  const button = document.createElement("button");
  const label = document.createElement("span");
  label.className = "label";
  label.textContent = `${attention} · ${kind}`;
  button.append(label, title);
  button.addEventListener("click", () => selectCandidate(index));
  item.append(button);
  byId("queue").append(item);
  return button;
});

function selectCandidate(index) {
  const { title, attention, kind, id, done } = report.queue[index];
  for (const [i, button] of buttons.entries()) {
    button.setAttribute("aria-pressed", String(i === index));
  }
  byId("plan-title").textContent = title;
  byId("attention").textContent = `${attention} · ${kind}`;
  byId("candidate-id").textContent = id;
  byId("done").textContent = done;
  showReport(false);
}

byId("count").textContent = report.queue.length;
const [rejection] = report.decisions;
byId("decision").textContent = `1 candidate hidden by a sample rejection. “${rejection.reason}”`;
byId("report-json").textContent = JSON.stringify(report.queue, null, 2);
reportToggle.addEventListener("click", () => showReport(byId("run-report").hidden));
byId("theme").addEventListener("change", (event) => {
  document.documentElement.dataset.theme = event.currentTarget.value;
});
selectCandidate(0);
