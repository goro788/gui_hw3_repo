(() => {
  const form = document.getElementById("table-form");
  const errorsEl = document.getElementById("errors");
  const container = document.getElementById("tableContainer");
  const clearBtn = document.getElementById("clear");

  const LIMIT_MIN = -50;
  const LIMIT_MAX = 50;
  const MAX_CELLS = 20000; // Guardrail

  function showErrors(messages) {
    errorsEl.innerHTML = messages.map(m => `<div>• ${m}</div>`).join("");
  }
  function showInfo(message) {
    // muted, non-error note (doesn't override errors)
    if (!message) return;
    const note = document.createElement("div");
    note.style.color = "#2563eb";
    note.style.fontWeight = "600";
    note.style.marginTop = "6px";
    note.textContent = message;
    errorsEl.appendChild(note);
  }
  function clearErrors() { errorsEl.textContent = ""; }

  function getRawInputs() {
    const hStartEl = document.getElementById("hStart");
    const hEndEl   = document.getElementById("hEnd");
    const vStartEl = document.getElementById("vStart");
    const vEndEl   = document.getElementById("vEnd");
    return {
      hStartEl, hEndEl, vStartEl, vEndEl,
      hStartRaw: hStartEl.value,
      hEndRaw:   hEndEl.value,
      vStartRaw: vStartEl.value,
      vEndRaw:   vEndEl.value,
    };
  }

  function validateAndNormalize() {
    const {
      hStartRaw, hEndRaw, vStartRaw, vEndRaw
    } = getRawInputs();

    const errs = [];

    // 1) Required checks BEFORE Number()
    const empties = [];
    if (hStartRaw.trim() === "") empties.push("Horizontal start");
    if (hEndRaw.trim()   === "") empties.push("Horizontal end");
    if (vStartRaw.trim() === "") empties.push("Vertical start");
    if (vEndRaw.trim()   === "") empties.push("Vertical end");
    if (empties.length) {
      errs.push(`Missing: ${empties.join(", ")}.`);
      return { errs };
    }

    // 2) Parse integers, reject non-integers
    const hStart = Number(hStartRaw);
    const hEnd   = Number(hEndRaw);
    const vStart = Number(vStartRaw);
    const vEnd   = Number(vEndRaw);

    for (const [name, val] of Object.entries({ hStart, hEnd, vStart, vEnd })) {
      if (!Number.isFinite(val)) errs.push(`${name} must be a number.`);
      if (!Number.isInteger(val)) errs.push(`${name} must be an integer.`);
    }

    // 3) Range limits
    const within = (x) => x >= LIMIT_MIN && x <= LIMIT_MAX;
    if (![hStart, hEnd, vStart, vEnd].every(within)) {
      errs.push(`All values must be between ${LIMIT_MIN} and ${LIMIT_MAX}.`);
    }

    // Stop early on fundamental errors
    if (errs.length) return { errs };

    // 4) Normalize (auto-swap if needed) and report a friendly note
    const normalizeRange = (a, b) => (a <= b ? [a, b] : [b, a]);
    const [hs, he] = normalizeRange(hStart, hEnd);
    const [vs, ve] = normalizeRange(vStart, vEnd);

    let info = "";
    if (hs !== hStart || he !== hEnd || vs !== vStart || ve !== vEnd) {
      info = "Start/end were reversed; ranges auto-corrected.";
    }

    // 5) Guardrail after normalization
    const w = Math.abs(he - hs) + 1;
    const h = Math.abs(ve - vs) + 1;
    if (w * h > MAX_CELLS) {
      errs.push(`Table too large (${w}×${h}). Please use smaller ranges.`);
      return { errs };
    }

    return { errs, info, hs, he, vs, ve };
  }

  function buildTable(hs, he, vs, ve) {
    const table = document.createElement("table");

    // THEAD
    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");
    const corner = document.createElement("th");
    corner.className = "corner";
    corner.textContent = "×";
    headRow.appendChild(corner);
    for (let x = hs; x <= he; x++) {
      const th = document.createElement("th");
      th.textContent = x;
      headRow.appendChild(th);
    }
    thead.appendChild(headRow);
    table.appendChild(thead);

    // TBODY
    const tbody = document.createElement("tbody");
    const frag = document.createDocumentFragment();
    for (let y = vs; y <= ve; y++) {
      const tr = document.createElement("tr");
      const th = document.createElement("th");
      th.scope = "row";
      th.textContent = y;
      tr.appendChild(th);
      for (let x = hs; x <= he; x++) {
        const td = document.createElement("td");
        td.textContent = x * y;
        tr.appendChild(td);
      }
      frag.appendChild(tr);
    }
    tbody.appendChild(frag);
    table.appendChild(tbody);
    return table;
  }

  function render() {
    const { errs, info, hs, he, vs, ve } = validateAndNormalize();
    if (errs && errs.length) {
      showErrors(errs);
      container.innerHTML = "";
      return;
    }
    clearErrors();
    if (info) showInfo(info);

    container.innerHTML = ""; // clear previous
    container.appendChild(buildTable(hs, he, vs, ve));
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    render();
  });

  clearBtn.addEventListener("click", () => {
    form.reset();
    document.getElementById("hStart").value = 1;
    document.getElementById("hEnd").value   = 5;
    document.getElementById("vStart").value = 5;
    document.getElementById("vEnd").value   = 8;
    clearErrors();
    container.innerHTML = "";
    document.getElementById("hStart").focus();
  });

  // Initial demo render
  render();
})();
