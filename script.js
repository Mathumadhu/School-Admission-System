const $ = (s) => document.querySelector(s);
const REQUIRED_DOCS = [
  "Passport-size photo",
  "Birth certificate",
  "Previous marksheet",
  "Transfer certificate",
  "Identity proof",
  "Parent's ID proof",
];
let applicants = JSON.parse(localStorage.getItem("alcottApplicants") || "[]");
let selectedId = null;
let toastTimer;
const save = () =>
  localStorage.setItem("alcottApplicants", JSON.stringify(applicants));
const statusClass = (s) => s.toLowerCase().replaceAll(" ", "-");
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
}
function esc(s = "") {
  return String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c],
  );
}
function renderStats() {
  let n = applicants.length,
    short = applicants.filter((a) =>
      ["Shortlisted", "Merit List"].includes(a.status),
    ).length,
    rev = applicants.filter((a) => a.status === "Under Review").length,
    adm = applicants.filter((a) => a.status === "Admitted").length;
  $("#totalApps").textContent = n;
  $("#statApplicants").textContent = n;
  $("#statShort").textContent = short;
  $("#statReview").textContent = rev;
  $("#statAdmitted").textContent = adm;
  $("#appCount").textContent = n;
  $("#progressBar").style.width =
    (n ? Math.min(100, Math.round((adm / n) * 100)) : 0) + "%";
  $("#progressText").textContent = n
    ? `${adm} of ${n} applicants admitted`
    : "Your portal is ready";
}
function renderList() {
  let q = $("#searchInput").value.toLowerCase(),
    st = $("#statusFilter").value;
  let filtered = applicants.filter(
    (a) =>
      (st === "All" || a.status === st) &&
      [a.name, a.email, a.course].join(" ").toLowerCase().includes(q),
  );
  $("#applicationList").innerHTML = filtered
    .map(
      (
        a,
      ) => `<button class="app-item ${a.id === selectedId ? "active" : ""}" data-id="${a.id}">
        <span><b>${esc(a.name)}</b><small>${esc(a.course)} · ${esc(a.email)}</small></span>
        <span class="status ${statusClass(a.status)}">${esc(a.status)}</span>
        </button>`,
    )
    .join("");
  $("#emptyState").style.display = filtered.length ? "none" : "block";
  document.querySelectorAll(".app-item").forEach(
    (b) =>
      (b.onclick = () => {
        selectedId = b.dataset.id;
        renderList();
        renderDetail();
      }),
  );
}
function renderDetail() {
  const a = applicants.find((x) => x.id === selectedId);
  if (!a) {
    $("#detailPanel").innerHTML ='<div class="detail-placeholder">                                                                    <div class="placeholder-icon"> ▤ </div><h3>Select an application </h3>                                                       <p>Choose an applicant from the list to see details, documents and review actions.</p></div>';
    return;
  }
  $("#detailPanel").innerHTML =
    `<div class="detail-head">
    <div><span class="eyebrow">APPLICATION ${esc(a.id.slice(-5).toUpperCase())}</span>
    <h3>${esc(a.name)}</h3>
    <p>${esc(a.email)} · ${esc(a.phone)}</p>
    </div>
    <span class="status ${statusClass(a.status)}">${esc(a.status)}</span>
    </div>
<div class="detail-actions">
    <button class="btn btn-outline btn-sm" data-status="Under Review">Mark review</button>
    <button class="btn btn-outline btn-sm" data-status="Shortlisted">Shortlist</button>
    <button class="btn btn-primary btn-sm" data-status="Admitted">Admit student</button>
    <button class="btn btn-outline btn-sm" data-status="Rejected">Reject</button>
    <button class="btn btn-outline btn-sm" id="letterBtn">Admission letter</button>
</div>
<div class="detail-section">
    <h4>Student details</h4>
    <div class="info-grid">
    <div>
     <span>Course</span><b>${esc(a.course)}</b>
    </div>
    <div>
    <span>Date of birth</span><b>${esc(a.dob || "—")}</b>
    </div>
    <div>
    <span>Gender</span><b>${esc(a.gender || "—")}</b>
    </div>
    <div>
    <span>Parent / guardian</span><b>${esc(a.parentName || "—")}</b>
    </div>
    <div>
    <span>Parent phone</span><b>${esc(a.parentPhone || "—")}</b>
    </div>
    <div>
    <span>Address</span><b>${esc(a.address || "—")}</b></div>
    </div>
</div>
<div class="detail-section">
    <h4>Documents <span class="muted">(simulated)</span></h4>
    ${REQUIRED_DOCS.map(
      (d) => {
        let f = (a.documents || []).find((x) =>
          x.toLowerCase().includes(d.split(" ")[0].toLowerCase()),
        );
        return `<div class="doc-chip">
        <span>▧ ${esc(d)}</span>
        <button data-doc="${esc(d)}">${f ? "Uploaded ✓" : "Mark uploaded +"}</button>
        </div>`;
      },
    ).join(
      "",
    )}
    <p class="note">${(a.documents || []).length} filename(s) attached in this demo.</p>
</div>
<div class="detail-section">
    <h4>Scores & merit</h4>
    <div class="score-row">
       <label>
          Academic score (%)<input id="academicScore" type="number" min="0" max="100" value="${Number(a.academic) || 0}">
       </label>
       <label>
          Entrance score<input id="entranceScore" type="number" min="0" max="100" value="${Number(a.entrance) || 0}">
       </label>
       <button class="btn btn-primary btn-sm" id="saveScores">Save</button>
    </div>
    <p class="note">Combined score: <b>${((Number(a.academic || 0) + Number(a.entrance || 0)) / 2).toFixed(1)}%</b></p>
</div>`;
  document.querySelectorAll("[data-status]").forEach(
    (b) =>
      (b.onclick = () => {
        a.status = b.dataset.status;
        if (a.status === "Admitted")
          a.admittedDate = new Date().toLocaleDateString();
        save();
        renderAll();
        toast("Application status updated");
      }),
  );
  document.querySelectorAll("[data-doc]").forEach(
    (b) =>
      (b.onclick = () => {
        a.documents = a.documents || [];
        let d = b.dataset.doc;
        if (a.documents.includes(d))
          a.documents = a.documents.filter((x) => x !== d);
        else a.documents.push(d);
        save();
        renderDetail();
        toast("Document checklist updated");
      }),
  );
  $("#saveScores").onclick = () => {
    a.academic = Number($("#academicScore").value);
    a.entrance = Number($("#entranceScore").value);
    save();
    renderAll();
    toast("Scores saved");
  };
  $("#letterBtn").onclick = () => {
    if (a.status !== "Admitted") {
      toast("Mark the applicant as Admitted first");
      return;
    }
    let w = window.open("", "_blank");
    if (w) {
      w.document.write(
        `<title>Admission Letter</title>
        <style>
        body{
        font:16px Arial;
        padding:50px;
        line-height:1.8
        }
        h1{
        color:#7857d8
        }
        </style>
        <h1>Admission Confirmation</h1>
        <p>Dear ${esc(a.name)},</p>
        <p>We are pleased to confirm your admission to <b>${esc(a.course)}</b>.</p>
        <p>Application reference: ${esc(a.id)}</p>
        <p>Regards,<br>Admissions Office</p>
        <button onclick="print()">Print / Save PDF</button>`,
      );
      w.document.close();
    } else toast("Allow pop-ups to generate the letter");
  };
}
function renderMerit() {
  let ranked = [...applicants].sort(
    (a, b) =>
      (Number(b.academic || 0) + Number(b.entrance || 0)) / 2 -
      (Number(a.academic || 0) + Number(a.entrance || 0)) / 2,
  );
  $("#meritRows").innerHTML = ranked.length
    ? ranked
        .map(
          (a, i) =>
            `<tr>
                <td>#${i + 1}</td>
                <td><b>${esc(a.name)}</b></td>
                <td>${esc(a.course)}</td>
                <td>${((Number(a.academic || 0) + Number(a.entrance || 0)) / 2).toFixed(1)}%</td>
                <td><span class="status ${statusClass(a.status)}">${esc(a.status)}</span></td>
             </tr>`,
        )
        .join("")
    : '<tr><td colspan="5" class="muted">No merit records yet. Submit an application to get started.</td></tr>';
}
function renderAll() {
  renderStats();
  renderList();
  renderDetail();
  renderMerit();
}
const dlg = $("#applicationDialog");
function openApp() {
  dlg.showModal();
}
$("#applyNow").onclick = openApp;
$("#newApp").onclick = openApp;
$("#closeDialog").onclick = () => dlg.close();
$("#cancelDialog").onclick = () => dlg.close();
$("#applicationForm").onsubmit = (e) => {
  e.preventDefault();
  let f = new FormData(e.target),
    files = [...$("#docFiles").files].map((x) => x.name);
  let a = {
    id: "APP-" + Date.now().toString().slice(-8),
    name: f.get("name").trim(),
    email: f.get("email").trim(),
    phone: f.get("phone"),
    dob: f.get("dob"),
    gender: f.get("gender"),
    course: f.get("course"),
    address: f.get("address"),
    parentName: f.get("parentName"),
    parentPhone: f.get("parentPhone"),
    academic: Number(f.get("academic")),
    entrance: Number(f.get("entrance")),
    documents: files,
    status: "Submitted",
    submittedDate: new Date().toISOString(),
  };
  applicants.unshift(a);
  selectedId = a.id;
  save();
  e.target.reset();
  dlg.close();
  renderAll();
  toast("Application submitted successfully");
};
$("#searchInput").oninput = renderList;
$("#statusFilter").onchange = renderList;
$("#loginBtn").onclick = () => $("#loginDialog").showModal();
$("#closeLogin").onclick = () => $("#loginDialog").close();
$("#loginForm").onsubmit = (e) => {
  e.preventDefault();
  $("#loginDialog").close();
  toast("Demo login successful — no account verified");
};
$("#themeBtn").onclick = () => {
  document.body.classList.toggle("dark");
  localStorage.setItem("alcottDark", document.body.classList.contains("dark"));
};
if (localStorage.getItem("alcottDark") === "true")
  document.body.classList.add("dark");
$("#exportBtn").onclick = () => {
  let rows = [
    [
      "Rank",
      "Name",
      "Email",
      "Course",
      "Academic",
      "Entrance",
      "Combined",
      "Status",
    ],
    ...applicants
      .slice()
      .sort((a, b) => b.academic + b.entrance - (a.academic + a.entrance))
      .map((a, i) => [
        i + 1,
        a.name,
        a.email,
        a.course,
        a.academic,
        a.entrance,
        ((a.academic + a.entrance) / 2).toFixed(1),
        a.status,
      ]),
  ];
  let csv = rows
    .map((r) =>
      r.map((v) => '"' + String(v ?? "").replaceAll('"', '""') + '"').join(","),
    )
    .join("\n");
  let blob = new Blob([csv], { type: "text/csv" }),
    url = URL.createObjectURL(blob),
    link = document.createElement("a");
  link.href = url;
  link.download = "admission-merit-list.csv";
  link.click();
  URL.revokeObjectURL(url);
  toast("CSV report exported");
};
renderAll();
