(function () {
  "use strict";

  const STORAGE_KEY = "vtop_marks_25mis0412_v1";
  const BOOKMARK_KEY = "vtop_marks_bookmarked_v1";
  const STATUS_OPTIONS = ["Present", "Absent", "On Duty", "Debarred"];
  const COURSE_TYPE_OPTIONS = ["Theory Only", "Embedded Theory", "Embedded Lab", "Lab Only", "Soft Skill"];

  // Modes: "none" (normal VTOP view), "marks" (key: E), "courses" (key: C)
  let activeMode = "none";
  let toastTimer = null;
  let coursesData = loadData();

  // DOM References
  const tbody = document.getElementById("marksTableBody");
  const editToolbar = document.getElementById("editToolbar");
  const editToolbarTitle = document.getElementById("editToolbarTitle");
  const editToolbarHint = document.getElementById("editToolbarHint");
  const switchMarksModeBtn = document.getElementById("switchMarksModeBtn");
  const switchCoursesModeBtn = document.getElementById("switchCoursesModeBtn");
  const addCourseBtn = document.getElementById("addCourseBtn");
  const doneEditBtn = document.getElementById("doneEditBtn");
  const resetMarksBtn = document.getElementById("resetMarksBtn");

  // Add Course Modal References
  const addCourseDialog = document.getElementById("addCourseDialog");
  const addCourseForm = document.getElementById("addCourseForm");
  const closeAddCourseBtn = document.getElementById("closeAddCourseBtn");
  const cancelAddCourseBtn = document.getElementById("cancelAddCourseBtn");
  const newCourseCode = document.getElementById("newCourseCode");
  const newCourseType = document.getElementById("newCourseType");
  const newCourseTitle = document.getElementById("newCourseTitle");
  const courseStructureNote = document.getElementById("courseStructureNote");
  const newClassNbrLabel = document.getElementById("newClassNbrLabel");
  const newClassNbr = document.getElementById("newClassNbr");
  const newCourseSystem = document.getElementById("newCourseSystem");
  const newFaculty = document.getElementById("newFaculty");
  const newSlotLabel = document.getElementById("newSlotLabel");
  const newSlot = document.getElementById("newSlot");
  const newCourseModeLabel = document.getElementById("newCourseModeLabel");
  const newCourseMode = document.getElementById("newCourseMode");
  const labFieldsSection = document.getElementById("labFieldsSection");
  const newLabClassNbr = document.getElementById("newLabClassNbr");
  const newLabSlot = document.getElementById("newLabSlot");
  const newLabCourseMode = document.getElementById("newLabCourseMode");
  const addCourseError = document.getElementById("addCourseError");

  // Header & Chrome References
  const homeBtn = document.getElementById("homeBtn");
  const printBtn = document.getElementById("printBtn");
  const bookmarkBtn = document.getElementById("bookmarkBtn");
  const etiquetteBtn = document.getElementById("etiquetteBtn");
  const etiquetteDialog = document.getElementById("etiquetteDialog");
  const closeEtiquetteBtn = document.getElementById("closeEtiquetteBtn");
  const okEtiquetteBtn = document.getElementById("okEtiquetteBtn");

  const sidebarToggleBtn = document.getElementById("sidebarToggleBtn");
  const sidebar = document.getElementById("sidebar");
  const sidebarBackdrop = document.getElementById("sidebarBackdrop");
  const sidebarCloseBtn = document.getElementById("sidebarCloseBtn");
  const toastEl = document.getElementById("toast");

  function generatePairId() {
    return "pair_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
  }

  function createTheoryMarks() {
    return [
      { slNo: 1, title: "Continuous Assessment Test - I", maxMark: 50, weightagePct: 15, status: "Present", scoredMark: 0.0, weightageMark: 0, remark: "" },
      { slNo: 2, title: "Continuous Assessment Test - II", maxMark: 50, weightagePct: 15, status: "Present", scoredMark: 0.0, weightageMark: 0, remark: "" },
      { slNo: 3, title: "Case Study - I", maxMark: 10, weightagePct: 10, status: "Present", scoredMark: 0.0, weightageMark: 0, remark: "" },
      { slNo: 4, title: "Quiz - I", maxMark: 10, weightagePct: 10, status: "Present", scoredMark: 0.0, weightageMark: 0, remark: "" },
      { slNo: 5, title: "Quiz - II", maxMark: 10, weightagePct: 10, status: "Present", scoredMark: 0.0, weightageMark: 0, remark: "" },
      { slNo: 6, title: "Final Assessment Test", maxMark: 100, weightagePct: 40, status: "Present", scoredMark: 0.0, weightageMark: 0, remark: "" }
    ];
  }

  function createLabMarks() {
    return Array.from({ length: 10 }, (_item, i) => ({
      slNo: i + 1,
      title: `Assessment - ${i + 1}`,
      maxMark: 10,
      weightagePct: 10,
      status: "Present",
      scoredMark: 0.0,
      weightageMark: 0,
      remark: ""
    }));
  }

  function createSoftSkillMarks() {
    return [
      { slNo: 1, title: "Assessment - 1", maxMark: 15, weightagePct: 15, status: "Present", scoredMark: 0.0, weightageMark: 0, remark: "" },
      { slNo: 2, title: "Assessment - 2", maxMark: 15, weightagePct: 15, status: "Present", scoredMark: 0.0, weightageMark: 0, remark: "" },
      { slNo: 3, title: "Continuous Assessment Test - I", maxMark: 30, weightagePct: 15, status: "Present", scoredMark: 0.0, weightageMark: 0, remark: "" },
      { slNo: 4, title: "Continuous Assessment Test - II", maxMark: 30, weightagePct: 15, status: "Present", scoredMark: 0.0, weightageMark: 0, remark: "" },
      { slNo: 5, title: "Final Assessment Test", maxMark: 50, weightagePct: 40, status: "Present", scoredMark: 0.0, weightageMark: 0, remark: "" }
    ];
  }

  function createMarksForType(courseType) {
    if (courseType === "Embedded Lab" || courseType === "Lab Only") {
      return createLabMarks();
    }
    if (courseType === "Soft Skill") {
      return createSoftSkillMarks();
    }
    return createTheoryMarks();
  }

  function ensurePairIds(data) {
    for (let i = 0; i < data.length - 1; i++) {
      const curr = data[i];
      const next = data[i + 1];
      if (
        curr.courseType === "Embedded Theory" &&
        next.courseType === "Embedded Lab" &&
        curr.courseCode === next.courseCode
      ) {
        const pid = curr.pairId || next.pairId || `pair_init_${i}_${curr.courseCode}`;
        curr.pairId = pid;
        next.pairId = pid;
      }
    }
    return data;
  }

  function renumberCourses() {
    coursesData.forEach((course, idx) => {
      course.slNo = idx + 1;
    });
  }

  function findPairedLabIndex(courseIndex) {
    const course = coursesData[courseIndex];
    if (!course || course.courseType !== "Embedded Theory") return -1;
    if (course.pairId) {
      const byPair = coursesData.findIndex(
        (c, idx) => idx !== courseIndex && c.pairId === course.pairId && c.courseType === "Embedded Lab"
      );
      if (byPair !== -1) return byPair;
    }
    const next = coursesData[courseIndex + 1];
    if (next && next.courseType === "Embedded Lab" && next.courseCode === course.courseCode) {
      return courseIndex + 1;
    }
    return -1;
  }

  function getNextClassNbr(offset = 1) {
    let maxNum = 3464;
    for (const c of coursesData) {
      const match = String(c.classNbr || "").match(/(\d+)$/);
      if (match) {
        const n = parseInt(match[1].slice(-5), 10);
        if (Number.isFinite(n) && n > maxNum) {
          maxNum = n;
        }
      }
    }
    return `VL20262701${String(maxNum + offset).padStart(5, "0")}`;
  }

  function cloneInitialData() {
    return ensurePairIds(JSON.parse(JSON.stringify(window.INITIAL_MARKS_DATA || [])));
  }

  function loadData() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return ensurePairIds(parsed);
        }
      }
    } catch (_err) {
      // Fallback to initial data if storage is unavailable
    }
    return cloneInitialData();
  }

  function saveData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(coursesData));
    } catch (_err) {
      // Ignore storage quota errors
    }
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function roundTo(num, decimals) {
    const factor = Math.pow(10, decimals);
    return Math.round((num + Number.EPSILON) * factor) / factor;
  }

  function computeWeightageMark(mark) {
    const maxMark = Number(mark.maxMark);
    const weightagePct = Number(mark.weightagePct);
    const scoredMark = Number(mark.scoredMark);

    if (mark.status === "Absent" || mark.status === "Debarred") {
      return 0;
    }
    if (!Number.isFinite(maxMark) || maxMark <= 0 || !Number.isFinite(weightagePct) || !Number.isFinite(scoredMark)) {
      return 0;
    }
    return roundTo((scoredMark / maxMark) * weightagePct, 2);
  }

  function formatScored(val) {
    const num = Number(val);
    if (!Number.isFinite(num)) return "0.0";
    return Number.isInteger(num) ? num.toFixed(1) : String(roundTo(num, 2));
  }

  function formatWeightage(val) {
    const num = roundTo(Number(val) || 0, 2);
    return String(num);
  }

  function computeCourseTotals(course) {
    let totalWeighted = 0;
    let totalWeightagePct = 0;
    for (const m of course.marks) {
      totalWeighted += computeWeightageMark(m);
      totalWeightagePct += Number(m.weightagePct) || 0;
    }
    return {
      totalWeighted: roundTo(totalWeighted, 2),
      totalWeightagePct: roundTo(totalWeightagePct, 2)
    };
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2600);
  }

  function renderTable() {
    const fragment = document.createDocumentFragment();
    const isMarksEdit = activeMode === "marks";
    const isCourseEdit = activeMode === "courses";

    coursesData.forEach((course, courseIndex) => {
      const totals = computeCourseTotals(course);
      const pairedLabIdx = findPairedLabIndex(courseIndex);

      // Course Summary Row
      const courseRow = document.createElement("tr");
      courseRow.className = "course-summary-row";
      courseRow.dataset.courseIndex = String(courseIndex);

      if (!isCourseEdit) {
        courseRow.innerHTML = `
          <td class="cell-slno">${escapeHtml(course.slNo)}</td>
          <td>${escapeHtml(course.classNbr)}</td>
          <td>${escapeHtml(course.courseCode)}</td>
          <td>
            <span>${escapeHtml(course.courseTitle)}</span>
            <span class="course-total-badge" id="course-badge-${courseIndex}">${formatWeightage(totals.totalWeighted)} / ${formatWeightage(totals.totalWeightagePct)}</span>
          </td>
          <td>${escapeHtml(course.courseType)}</td>
          <td>${escapeHtml(course.courseSystem)}</td>
          <td>${escapeHtml(course.faculty)}</td>
          <td>${escapeHtml(course.slot)}</td>
          <td>${escapeHtml(course.courseMode)}</td>
        `;
      } else {
        const typeOptionsHtml = COURSE_TYPE_OPTIONS.map(
          (opt) => `<option value="${opt}"${course.courseType === opt ? " selected" : ""}>${opt}</option>`
        ).join("");

        const canAddLab =
          course.courseType === "Theory Only" ||
          (course.courseType === "Embedded Theory" && pairedLabIdx === -1);

        const labHelperHtml = canAddLab
          ? `<button type="button" class="mini-action-btn" data-action="attach-lab" data-course-index="${courseIndex}" title="Add an Embedded Lab marks table below this course">+ Add Lab Table</button>`
          : "";

        courseRow.innerHTML = `
          <td class="cell-slno">${escapeHtml(course.slNo)}</td>
          <td>
            <input
              type="text"
              class="inline-input"
              data-course-field="classNbr"
              aria-label="ClassNbr for row ${course.slNo}"
              value="${escapeHtml(course.classNbr)}"
            />
          </td>
          <td>
            <input
              type="text"
              class="inline-input"
              data-course-field="courseCode"
              aria-label="Course Code for row ${course.slNo}"
              value="${escapeHtml(course.courseCode)}"
            />
          </td>
          <td>
            <input
              type="text"
              class="inline-input course-title-input"
              data-course-field="courseTitle"
              aria-label="Course Title for row ${course.slNo}"
              value="${escapeHtml(course.courseTitle)}"
            />
          </td>
          <td>
            <div class="course-type-edit-wrap">
              <select
                class="inline-select"
                data-course-field="courseType"
                aria-label="Course Type for ${escapeHtml(course.courseTitle)}"
              >
                ${typeOptionsHtml}
              </select>
              ${labHelperHtml}
            </div>
          </td>
          <td>
            <input
              type="text"
              class="inline-input"
              data-course-field="courseSystem"
              aria-label="Course System for row ${course.slNo}"
              value="${escapeHtml(course.courseSystem)}"
            />
          </td>
          <td>
            <input
              type="text"
              class="inline-input"
              data-course-field="faculty"
              aria-label="Faculty for row ${course.slNo}"
              value="${escapeHtml(course.faculty)}"
            />
          </td>
          <td>
            <input
              type="text"
              class="inline-input"
              data-course-field="slot"
              aria-label="Slot for row ${course.slNo}"
              value="${escapeHtml(course.slot)}"
            />
          </td>
          <td>
            <div class="course-edit-cell-wrap">
              <input
                type="text"
                class="inline-input"
                data-course-field="courseMode"
                aria-label="Course Mode for row ${course.slNo}"
                value="${escapeHtml(course.courseMode)}"
              />
              <button
                type="button"
                class="delete-course-btn"
                data-action="delete-course"
                data-course-index="${courseIndex}"
                title="Delete course"
                aria-label="Delete ${escapeHtml(course.courseTitle)}"
              >×</button>
            </div>
          </td>
        `;
      }
      fragment.appendChild(courseRow);

      // Nested Marks Sub-Table Row
      const nestedRow = document.createElement("tr");
      nestedRow.className = "nested-container-row";

      const nestedTd = document.createElement("td");
      nestedTd.colSpan = 9;
      nestedTd.className = "nested-td";

      const innerRowsHtml = course.marks
        .map((mark, markIndex) => {
          const wtMark = computeWeightageMark(mark);
          if (!isMarksEdit) {
            const statusClass = mark.status === "Absent" || mark.status === "Debarred" ? ' class="status-absent"' : "";
            return `
              <tr>
                <td>${markIndex + 1}</td>
                <td>${escapeHtml(mark.title)}</td>
                <td>${formatWeightage(mark.maxMark)}</td>
                <td>${formatWeightage(mark.weightagePct)}</td>
                <td${statusClass}>${escapeHtml(mark.status)}</td>
                <td>${formatScored(mark.scoredMark)}</td>
                <td>${formatWeightage(wtMark)}</td>
                <td>${escapeHtml(mark.remark)}</td>
              </tr>
            `;
          }

          const statusOptionsHtml = STATUS_OPTIONS.map(
            (opt) => `<option value="${opt}"${mark.status === opt ? " selected" : ""}>${opt}</option>`
          ).join("");

          const isOverMax = Number(mark.scoredMark) > Number(mark.maxMark);

          return `
            <tr data-course-index="${courseIndex}" data-mark-index="${markIndex}">
              <td>${markIndex + 1}</td>
              <td>
                <input
                  type="text"
                  class="inline-input"
                  data-field="title"
                  aria-label="Mark Title for ${escapeHtml(course.courseTitle)} row ${markIndex + 1}"
                  value="${escapeHtml(mark.title)}"
                />
              </td>
              <td>
                <input
                  type="number"
                  step="any"
                  min="0"
                  class="inline-input inline-input-num"
                  data-field="maxMark"
                  aria-label="Max Mark for ${escapeHtml(mark.title)}"
                  value="${escapeHtml(mark.maxMark)}"
                />
              </td>
              <td>
                <input
                  type="number"
                  step="any"
                  min="0"
                  max="100"
                  class="inline-input inline-input-num"
                  data-field="weightagePct"
                  aria-label="Weightage percent for ${escapeHtml(mark.title)}"
                  value="${escapeHtml(mark.weightagePct)}"
                />
              </td>
              <td>
                <select
                  class="inline-select"
                  data-field="status"
                  aria-label="Status for ${escapeHtml(mark.title)}"
                >
                  ${statusOptionsHtml}
                </select>
              </td>
              <td>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  class="inline-input inline-input-num${isOverMax ? " is-invalid" : ""}"
                  data-field="scoredMark"
                  aria-label="Scored Mark for ${escapeHtml(mark.title)}"
                  value="${escapeHtml(mark.scoredMark)}"
                />
              </td>
              <td class="wt-mark-updated" id="wt-${courseIndex}-${markIndex}">${formatWeightage(wtMark)}</td>
              <td class="td-remark">
                <div class="remark-edit-wrap">
                  <input
                    type="text"
                    class="inline-input"
                    data-field="remark"
                    aria-label="Remark for ${escapeHtml(mark.title)}"
                    value="${escapeHtml(mark.remark)}"
                    placeholder="-"
                  />
                  <button
                    type="button"
                    class="delete-row-btn"
                    data-action="delete-mark"
                    data-course-index="${courseIndex}"
                    data-mark-index="${markIndex}"
                    title="Remove assessment row"
                    aria-label="Remove ${escapeHtml(mark.title)}"
                  >×</button>
                </div>
              </td>
            </tr>
          `;
        })
        .join("");

      nestedTd.innerHTML = `
        <table class="marks-inner-table" aria-label="Marks for ${escapeHtml(course.courseCode)} ${escapeHtml(course.courseTitle)}">
          <thead>
            <tr>
              <th class="in-col-slno">Sl.No.</th>
              <th class="in-col-title">Mark Title</th>
              <th class="in-col-max">Max. Mark</th>
              <th class="in-col-wt">Weightage %</th>
              <th class="in-col-status">Status</th>
              <th class="in-col-scored">Scored Mark</th>
              <th class="in-col-wtmark">Weightage Mark</th>
              <th class="in-col-remark">Remark</th>
            </tr>
          </thead>
          <tbody>
            ${innerRowsHtml}
          </tbody>
        </table>
        <div class="inner-edit-footer">
          <button
            type="button"
            class="add-row-btn"
            data-action="add-mark"
            data-course-index="${courseIndex}"
          >+ Add Assessment</button>
          <span class="footer-total-text" id="footer-total-${courseIndex}">
            Weighted Total: ${formatWeightage(totals.totalWeighted)} / ${formatWeightage(totals.totalWeightagePct)}
          </span>
        </div>
      `;

      nestedRow.appendChild(nestedTd);
      fragment.appendChild(nestedRow);
    });

    tbody.innerHTML = "";
    tbody.appendChild(fragment);
  }

  function updateCourseTotalsUI(courseIndex) {
    const course = coursesData[courseIndex];
    if (!course) return;
    const totals = computeCourseTotals(course);
    const badge = document.getElementById(`course-badge-${courseIndex}`);
    if (badge) {
      badge.textContent = `${formatWeightage(totals.totalWeighted)} / ${formatWeightage(totals.totalWeightagePct)}`;
    }
    const footer = document.getElementById(`footer-total-${courseIndex}`);
    if (footer) {
      footer.textContent = `Weighted Total: ${formatWeightage(totals.totalWeighted)} / ${formatWeightage(totals.totalWeightagePct)}`;
    }
  }

  function setMode(nextMode, announce = true) {
    activeMode = nextMode;
    const isMarks = activeMode === "marks";
    const isCourses = activeMode === "courses";

    document.body.classList.toggle("edit-mode", isMarks);
    document.body.classList.toggle("course-edit-mode", isCourses);
    editToolbar.hidden = activeMode === "none";

    switchMarksModeBtn.classList.toggle("active", isMarks);
    switchMarksModeBtn.setAttribute("aria-selected", String(isMarks));
    switchCoursesModeBtn.classList.toggle("active", isCourses);
    switchCoursesModeBtn.setAttribute("aria-selected", String(isCourses));
    addCourseBtn.hidden = !isCourses;

    if (isMarks) {
      editToolbarTitle.textContent = "Marks Edit Mode";
      editToolbarHint.textContent = "Edit any subject mark. Weightage recalculates automatically and saves.";
    } else if (isCourses) {
      editToolbarTitle.textContent = "Course Edit Mode";
      editToolbarHint.textContent = "Rename courses, change type (Theory Only / Embedded Lab), or add new courses.";
    }

    renderTable();

    if (isMarks) {
      const firstScored = tbody.querySelector('input[data-field="scoredMark"]');
      if (firstScored) {
        firstScored.focus();
        firstScored.select();
      }
      if (announce) {
        showToast("Marks Edit Mode ON (press C for courses, Esc to finish)");
      }
    } else if (isCourses) {
      const firstTitle = tbody.querySelector('input[data-course-field="courseTitle"]');
      if (firstTitle) {
        firstTitle.focus();
      }
      if (announce) {
        showToast("Course Edit Mode ON (press E for marks, Esc to finish)");
      }
    } else if (announce) {
      showToast("Edit Mode OFF — changes saved");
    }
  }

  function syncPairedCourseField(courseIndex, field, value) {
    const course = coursesData[courseIndex];
    if (!course || !course.pairId) return;
    if (field !== "courseTitle" && field !== "courseCode" && field !== "courseSystem" && field !== "faculty") {
      return;
    }
    coursesData.forEach((other, idx) => {
      if (idx !== courseIndex && other.pairId === course.pairId) {
        other[field] = value;
        const pairedRow = tbody.querySelector(`tr.course-summary-row[data-course-index="${idx}"]`);
        const pairedInput = pairedRow?.querySelector(`input[data-course-field="${field}"]`);
        if (pairedInput) {
          pairedInput.value = value;
        }
      }
    });
  }

  function attachEmbeddedLab(courseIndex) {
    const course = coursesData[courseIndex];
    if (!course) return;
    const existingLabIdx = findPairedLabIndex(courseIndex);
    if (existingLabIdx !== -1) {
      showToast("This course already has an Embedded Lab marks table");
      return;
    }
    const pairId = course.pairId || generatePairId();
    course.courseType = "Embedded Theory";
    course.pairId = pairId;

    const labCourse = {
      slNo: courseIndex + 2,
      classNbr: getNextClassNbr(1),
      courseCode: course.courseCode,
      courseTitle: course.courseTitle,
      courseType: "Embedded Lab",
      courseSystem: course.courseSystem || "ACE",
      faculty: course.faculty,
      slot: "L31+L32",
      courseMode: "LBC02",
      pairId,
      marks: createLabMarks()
    };

    coursesData.splice(courseIndex + 1, 0, labCourse);
    renumberCourses();
    saveData();
    renderTable();
    showToast(`Added Embedded Lab marks table for ${course.courseCode || course.courseTitle}`);
  }

  // Handle inline input edits (both Marks Edit Mode & Course Edit Mode)
  tbody.addEventListener("input", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;

    // 1. Course summary inline edit
    const courseField = target.dataset.courseField;
    if (courseField) {
      const courseRow = target.closest("tr.course-summary-row[data-course-index]");
      if (!courseRow) return;
      const courseIndex = Number(courseRow.dataset.courseIndex);
      const course = coursesData[courseIndex];
      if (!course) return;
      course[courseField] = target.value;
      syncPairedCourseField(courseIndex, courseField, target.value);
      saveData();
      return;
    }

    // 2. Marks inline edit
    const row = target.closest("tr[data-course-index][data-mark-index]");
    if (!row) return;

    const courseIndex = Number(row.dataset.courseIndex);
    const markIndex = Number(row.dataset.markIndex);
    const field = target.dataset.field;
    const mark = coursesData[courseIndex]?.marks?.[markIndex];
    if (!mark || !field) return;

    if (field === "title" || field === "remark") {
      mark[field] = target.value;
    } else {
      const parsed = parseFloat(target.value);
      if (Number.isNaN(parsed) || parsed < 0) {
        target.classList.add("is-invalid");
        return;
      }
      mark[field] = parsed;
      target.classList.remove("is-invalid");

      const scoredInput = row.querySelector('input[data-field="scoredMark"]');
      if (scoredInput) {
        const overMax = Number(mark.scoredMark) > Number(mark.maxMark);
        scoredInput.classList.toggle("is-invalid", overMax);
      }

      const wtMark = computeWeightageMark(mark);
      mark.weightageMark = wtMark;
      const wtCell = document.getElementById(`wt-${courseIndex}-${markIndex}`);
      if (wtCell) {
        wtCell.textContent = formatWeightage(wtMark);
      }
      updateCourseTotalsUI(courseIndex);
    }

    saveData();
  });

  // Handle dropdown changes (Mark Status & Course Type)
  tbody.addEventListener("change", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLSelectElement)) return;

    // 1. Course Type change
    if (target.dataset.courseField === "courseType") {
      const courseRow = target.closest("tr.course-summary-row[data-course-index]");
      if (!courseRow) return;
      const courseIndex = Number(courseRow.dataset.courseIndex);
      const course = coursesData[courseIndex];
      if (!course) return;

      const prevType = course.courseType;
      const newType = target.value;
      if (prevType === newType) return;

      if (prevType === "Embedded Theory" && newType === "Theory Only") {
        const labIdx = findPairedLabIndex(courseIndex);
        if (labIdx !== -1) {
          const removeLab = window.confirm(
            `Switching "${course.courseTitle}" to Theory Only will remove its paired Embedded Lab marks table. Continue?`
          );
          if (!removeLab) {
            target.value = prevType;
            return;
          }
          coursesData.splice(labIdx, 1);
        }
        delete course.pairId;
        course.courseType = "Theory Only";
        renumberCourses();
        saveData();
        renderTable();
        showToast(`${course.courseCode} set to Theory Only (no lab marks table)`);
        return;
      }

      if (prevType === "Theory Only" && newType === "Embedded Theory") {
        attachEmbeddedLab(courseIndex);
        return;
      }

      // Switching between Lab Only / Theory Only / Soft Skill updates template only if user agrees
      const needsTemplateSwap =
        (newType === "Lab Only" || newType === "Embedded Lab") !==
          (prevType === "Lab Only" || prevType === "Embedded Lab") ||
        (newType === "Soft Skill") !== (prevType === "Soft Skill");

      course.courseType = newType;
      if (needsTemplateSwap) {
        const swap = window.confirm(
          `Replace the marks table rows of "${course.courseTitle}" with the default ${newType} template?`
        );
        if (swap) {
          course.marks = createMarksForType(newType);
        }
      }
      if (newType === "Lab Only" || newType === "Soft Skill" || newType === "Theory Only") {
        delete course.pairId;
      }
      saveData();
      renderTable();
      showToast(`Updated course type to ${newType}`);
      return;
    }

    // 2. Mark Status change
    const row = target.closest("tr[data-course-index][data-mark-index]");
    if (!row) return;

    const courseIndex = Number(row.dataset.courseIndex);
    const markIndex = Number(row.dataset.markIndex);
    const mark = coursesData[courseIndex]?.marks?.[markIndex];
    if (!mark) return;

    if (target.dataset.field === "status") {
      mark.status = target.value;
      const wtMark = computeWeightageMark(mark);
      mark.weightageMark = wtMark;
      const wtCell = document.getElementById(`wt-${courseIndex}-${markIndex}`);
      if (wtCell) {
        wtCell.textContent = formatWeightage(wtMark);
      }
      updateCourseTotalsUI(courseIndex);
      saveData();
    }
  });

  // Button actions inside table (Add/Delete Assessment, Attach Lab, Delete Course)
  tbody.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-action]");
    if (!btn) return;
    const action = btn.dataset.action;
    const courseIndex = Number(btn.dataset.courseIndex);
    const course = coursesData[courseIndex];
    if (!course) return;

    if (action === "add-mark") {
      const nextNum = course.marks.length + 1;
      course.marks.push({
        slNo: nextNum,
        title: `Assessment - ${nextNum}`,
        maxMark: 10,
        weightagePct: 10,
        status: "Present",
        scoredMark: 0,
        weightageMark: 0,
        remark: ""
      });
      saveData();
      renderTable();
      showToast(`Added assessment to ${course.courseCode}`);
    } else if (action === "delete-mark") {
      const markIndex = Number(btn.dataset.markIndex);
      if (course.marks.length <= 1) {
        showToast("Keep at least one assessment row per subject");
        return;
      }
      course.marks.splice(markIndex, 1);
      course.marks.forEach((m, i) => {
        m.slNo = i + 1;
      });
      saveData();
      renderTable();
      showToast(`Removed assessment from ${course.courseCode}`);
    } else if (action === "attach-lab") {
      attachEmbeddedLab(courseIndex);
    } else if (action === "delete-course") {
      const labIdx = findPairedLabIndex(courseIndex);
      if (labIdx !== -1) {
        const removeBoth = window.confirm(
          `Delete "${course.courseTitle}" (${course.courseCode}) AND its paired Embedded Lab marks table?`
        );
        if (!removeBoth) return;
        const first = Math.min(courseIndex, labIdx);
        const second = Math.max(courseIndex, labIdx);
        coursesData.splice(second, 1);
        coursesData.splice(first, 1);
      } else {
        const ok = window.confirm(`Delete "${course.courseTitle}" (${course.courseCode})?`);
        if (!ok) return;
        coursesData.splice(courseIndex, 1);
      }
      renumberCourses();
      saveData();
      renderTable();
      showToast(`Deleted course ${course.courseCode || course.courseTitle}`);
    }
  });

  // Add Course Modal Logic
  function updateAddCourseFormUI() {
    const selected = newCourseType.value;
    const isEmbedded = selected === "Theory with Embedded Lab";
    const isLabOnly = selected === "Lab Only";
    const isSoftSkill = selected === "Soft Skill";

    labFieldsSection.hidden = !isEmbedded;

    if (isEmbedded) {
      courseStructureNote.innerHTML =
        "Creates <strong>2 paired tables</strong>: an <strong>Embedded Theory</strong> marks table (6 rows) and an <strong>Embedded Lab</strong> marks table (10 rows) right below it.";
      newClassNbrLabel.textContent = "Theory ClassNbr";
      newSlotLabel.textContent = "Theory Slot";
      newCourseModeLabel.textContent = "Theory Course Mode";
      if (!newSlot.value || newSlot.value.startsWith("L")) newSlot.value = "D2+TD2";
      newCourseMode.value = "CBL09";
    } else if (isLabOnly) {
      courseStructureNote.innerHTML =
        "Creates <strong>1 table</strong>: Lab marks table only (Assessment - 1 to 10). No theory marks table will be added.";
      newClassNbrLabel.textContent = "ClassNbr";
      newSlotLabel.textContent = "Slot";
      newCourseModeLabel.textContent = "Course Mode";
      if (!newSlot.value || !newSlot.value.startsWith("L")) newSlot.value = "L3+L4";
      newCourseMode.value = "LBC02";
    } else if (isSoftSkill) {
      courseStructureNote.innerHTML =
        "Creates <strong>1 table</strong>: Soft Skill marks table (Assessment 1 &amp; 2, CAT-I, CAT-II, Final Assessment Test).";
      newClassNbrLabel.textContent = "ClassNbr";
      newSlotLabel.textContent = "Slot";
      newCourseModeLabel.textContent = "Course Mode";
      if (!newSlot.value || newSlot.value.startsWith("L")) newSlot.value = "G1+TG1";
      newCourseMode.value = "SBC01";
    } else {
      courseStructureNote.innerHTML =
        "Creates <strong>1 table</strong>: Theory marks table only (CAT-I, CAT-II, Case Study - I, Quiz - I, Quiz - II, Final Assessment Test). <strong>No lab marks table</strong> will be added.";
      newClassNbrLabel.textContent = "ClassNbr";
      newSlotLabel.textContent = "Slot";
      newCourseModeLabel.textContent = "Course Mode";
      if (!newSlot.value || newSlot.value.startsWith("L")) newSlot.value = "D2+TD2";
      newCourseMode.value = "CBL09";
    }
  }

  function openAddCourseModal() {
    addCourseForm.reset();
    addCourseError.hidden = true;
    newCourseType.value = "Theory Only";
    newCourseSystem.value = "ACE";
    newClassNbr.value = getNextClassNbr(1);
    newLabClassNbr.value = getNextClassNbr(12);
    newSlot.value = "D2+TD2";
    newLabSlot.value = "L31+L32";
    newCourseMode.value = "CBL09";
    newLabCourseMode.value = "LBC02";
    updateAddCourseFormUI();

    if (typeof addCourseDialog.showModal === "function") {
      addCourseDialog.showModal();
      newCourseCode.focus();
    }
  }

  newCourseType.addEventListener("change", updateAddCourseFormUI);
  addCourseBtn.addEventListener("click", openAddCourseModal);
  closeAddCourseBtn.addEventListener("click", () => addCourseDialog.close());
  cancelAddCourseBtn.addEventListener("click", () => addCourseDialog.close());
  addCourseDialog.addEventListener("click", (event) => {
    if (event.target === addCourseDialog) {
      addCourseDialog.close();
    }
  });

  addCourseForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const code = newCourseCode.value.trim().toUpperCase();
    const title = newCourseTitle.value.trim();
    const selectedType = newCourseType.value;

    if (!code || !title) {
      addCourseError.textContent = "Please enter both a Course Code and Course Title.";
      addCourseError.hidden = false;
      if (!code) newCourseCode.focus();
      else newCourseTitle.focus();
      return;
    }

    addCourseError.hidden = true;
    const classNbr = newClassNbr.value.trim() || getNextClassNbr(1);
    const courseSystem = newCourseSystem.value.trim() || "ACE";
    const faculty = newFaculty.value.trim().toUpperCase() || "TBA";
    const slot = newSlot.value.trim().toUpperCase() || (selectedType === "Lab Only" ? "L3+L4" : "D2+TD2");
    const courseMode = newCourseMode.value.trim().toUpperCase() || "CBL09";

    const newStartIndex = coursesData.length;

    if (selectedType === "Theory with Embedded Lab") {
      const pairId = generatePairId();
      const labClassNbr = newLabClassNbr.value.trim() || getNextClassNbr(12);
      const labSlot = newLabSlot.value.trim().toUpperCase() || "L31+L32";
      const labMode = newLabCourseMode.value.trim().toUpperCase() || "LBC02";

      coursesData.push({
        slNo: newStartIndex + 1,
        classNbr,
        courseCode: code,
        courseTitle: title,
        courseType: "Embedded Theory",
        courseSystem,
        faculty,
        slot,
        courseMode,
        pairId,
        marks: createTheoryMarks()
      });

      coursesData.push({
        slNo: newStartIndex + 2,
        classNbr: labClassNbr,
        courseCode: code,
        courseTitle: title,
        courseType: "Embedded Lab",
        courseSystem,
        faculty,
        slot: labSlot,
        courseMode: labMode,
        pairId,
        marks: createLabMarks()
      });
    } else {
      coursesData.push({
        slNo: newStartIndex + 1,
        classNbr,
        courseCode: code,
        courseTitle: title,
        courseType: selectedType,
        courseSystem,
        faculty,
        slot,
        courseMode,
        marks: createMarksForType(selectedType)
      });
    }

    renumberCourses();
    saveData();
    renderTable();
    addCourseDialog.close();

    const addedRow = tbody.querySelector(`tr.course-summary-row[data-course-index="${newStartIndex}"]`);
    if (addedRow) {
      addedRow.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    const msg =
      selectedType === "Theory with Embedded Lab"
        ? `Added ${code} with Theory + Embedded Lab tables`
        : `Added ${code} (${selectedType})`;
    showToast(msg);
  });

  // ArrowUp / ArrowDown navigation for text inputs inside table
  tbody.addEventListener("keydown", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    if (target.type === "number") return;

    const attr = target.dataset.field ? "data-field" : target.dataset.courseField ? "data-course-field" : null;
    if (!attr) return;
    const val = target.dataset.field || target.dataset.courseField;
    const inputs = Array.from(tbody.querySelectorAll(`input[${attr}="${val}"]`));
    const idx = inputs.indexOf(target);
    if (idx === -1) return;
    const nextIdx = event.key === "ArrowDown" ? idx + 1 : idx - 1;
    if (inputs[nextIdx]) {
      event.preventDefault();
      inputs[nextIdx].focus();
      inputs[nextIdx].select();
    }
  });

  // Hidden global keyboard shortcuts:
  // 'E' -> toggle Marks Edit Mode
  // 'C' -> toggle Course Edit Mode (rename courses, change type, add/delete courses)
  // 'Esc' -> close dialogs/menus or exit active edit mode
  document.addEventListener("keydown", (event) => {
    if (addCourseDialog.open || etiquetteDialog.open) return;

    const active = document.activeElement;
    const isTyping =
      active &&
      (active.tagName === "INPUT" ||
        active.tagName === "TEXTAREA" ||
        active.tagName === "SELECT" ||
        active.isContentEditable);

    if (event.key === "Escape") {
      closeAllDropdowns();
      if (!sidebar.hidden) {
        toggleSidebar(false);
        return;
      }
      if (activeMode !== "none") {
        setMode("none");
      }
      return;
    }

    if (isTyping || event.ctrlKey || event.metaKey || event.altKey) return;

    if (event.key === "e" || event.key === "E") {
      event.preventDefault();
      setMode(activeMode === "marks" ? "none" : "marks");
    } else if (event.key === "c" || event.key === "C") {
      event.preventDefault();
      setMode(activeMode === "courses" ? "none" : "courses");
    }
  });

  // Hidden mobile/touch alternate access (no visible buttons):
  // - Triple-tap the VIT (Vellore Campus) logo -> toggle Marks Edit Mode (same as E)
  // - Triple-tap the blue table header row -> toggle Course Edit Mode (same as C)
  function attachTripleTap(element, onTripleTap) {
    if (!element) return;
    let tapCount = 0;
    let lastTapTime = 0;
    let resetTimer = null;

    element.addEventListener("click", (event) => {
      const now = Date.now();
      if (now - lastTapTime <= 600) {
        tapCount += 1;
      } else {
        tapCount = 1;
      }
      lastTapTime = now;

      clearTimeout(resetTimer);
      if (tapCount >= 3) {
        tapCount = 0;
        lastTapTime = 0;
        event.preventDefault();
        if (navigator.vibrate) {
          navigator.vibrate(35);
        }
        onTripleTap();
        return;
      }

      if (tapCount > 1 && element.tagName === "A") {
        event.preventDefault();
      }
      resetTimer = setTimeout(() => {
        tapCount = 0;
      }, 650);
    });
  }

  attachTripleTap(document.querySelector(".brand"), () => {
    setMode(activeMode === "marks" ? "none" : "marks");
  });

  attachTripleTap(document.querySelector(".outer-head-row"), () => {
    setMode(activeMode === "courses" ? "none" : "courses");
  });

  // Toolbar controls
  switchMarksModeBtn.addEventListener("click", () => setMode("marks"));
  switchCoursesModeBtn.addEventListener("click", () => setMode("courses"));
  doneEditBtn.addEventListener("click", () => setMode("none"));

  resetMarksBtn.addEventListener("click", () => {
    const confirmed = window.confirm("Reset all subjects and marks back to the original screenshot values?");
    if (!confirmed) return;
    coursesData = cloneInitialData();
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (_err) {
      // Ignore
    }
    renderTable();
    showToast("Courses and marks reset to original values");
  });

  // Dropdown management
  function closeAllDropdowns(exceptWrap = null) {
    document.querySelectorAll(".dropdown-wrap, .nav-item-wrap").forEach((wrap) => {
      if (wrap === exceptWrap) return;
      const menu = wrap.querySelector(".dropdown-menu");
      const trigger = wrap.querySelector("button");
      if (menu) menu.hidden = true;
      if (trigger) trigger.setAttribute("aria-expanded", "false");
    });
  }

  document.querySelectorAll(".quick-links-btn, .profile-btn, .sub-nav-link").forEach((btn) => {
    btn.addEventListener("click", (event) => {
      event.stopPropagation();
      const wrap = btn.closest(".dropdown-wrap, .nav-item-wrap");
      const menu = wrap?.querySelector(".dropdown-menu");
      if (!menu) return;
      const willOpen = menu.hidden;
      closeAllDropdowns(wrap);
      menu.hidden = !willOpen;
      btn.setAttribute("aria-expanded", String(willOpen));
    });
  });

  document.addEventListener("click", () => closeAllDropdowns());

  document.querySelectorAll("[data-toast]").forEach((el) => {
    el.addEventListener("click", () => {
      closeAllDropdowns();
      toggleSidebar(false);
      showToast(el.dataset.toast);
    });
  });

  // Header actions
  homeBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    showToast("Home — Marks View");
  });

  printBtn.addEventListener("click", () => {
    window.print();
  });

  // Bookmark persistence
  let isBookmarked = false;
  try {
    isBookmarked = localStorage.getItem(BOOKMARK_KEY) === "1";
  } catch (_err) {
    isBookmarked = false;
  }
  function updateBookmarkUI() {
    bookmarkBtn.classList.toggle("bookmarked", isBookmarked);
    bookmarkBtn.setAttribute("aria-pressed", String(isBookmarked));
  }
  updateBookmarkUI();
  bookmarkBtn.addEventListener("click", () => {
    isBookmarked = !isBookmarked;
    updateBookmarkUI();
    try {
      localStorage.setItem(BOOKMARK_KEY, isBookmarked ? "1" : "0");
    } catch (_err) {
      // Ignore
    }
    showToast(isBookmarked ? "Marks View added to bookmarks" : "Removed from bookmarks");
  });

  // Campus Etiquette Modal
  etiquetteBtn.addEventListener("click", () => {
    if (typeof etiquetteDialog.showModal === "function") {
      etiquetteDialog.showModal();
    } else {
      showToast("Maintain academic integrity and campus decorum.");
    }
  });
  closeEtiquetteBtn.addEventListener("click", () => etiquetteDialog.close());
  okEtiquetteBtn.addEventListener("click", () => etiquetteDialog.close());
  etiquetteDialog.addEventListener("click", (event) => {
    if (event.target === etiquetteDialog) {
      etiquetteDialog.close();
    }
  });

  // Sidebar Drawer
  function toggleSidebar(open) {
    sidebar.hidden = !open;
    sidebarBackdrop.hidden = !open;
    sidebarToggleBtn.setAttribute("aria-expanded", String(open));
  }
  sidebarToggleBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    toggleSidebar(sidebar.hidden);
  });
  sidebarCloseBtn.addEventListener("click", () => toggleSidebar(false));
  sidebarBackdrop.addEventListener("click", () => toggleSidebar(false));

  // Initial Render
  renderTable();
})();
