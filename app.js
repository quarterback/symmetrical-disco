const STANDARD_WARNING =
  "GOVERNMENT WARNING: (1) According to the Surgeon General, women should not drink alcoholic beverages during pregnancy because of the risk of birth defects. (2) Consumption of alcoholic beverages impairs your ability to drive a car or operate machinery, and may cause health problems.";

const fields = {
  brand: document.querySelector("#brand"),
  classType: document.querySelector("#classType"),
  abv: document.querySelector("#abv"),
  netContents: document.querySelector("#netContents"),
  producer: document.querySelector("#producer"),
  origin: document.querySelector("#origin"),
};

const fileInput = document.querySelector("#file-input");
const manualText = document.querySelector("#manual-text");
const results = document.querySelector("#results");
const runButton = document.querySelector("#run-review");
const statusPill = document.querySelector("#ocr-status");
const dropZone = document.querySelector("#drop-zone");
const loadSample = document.querySelector("#load-sample");
const sampleLabel = document.querySelector("#sample-label");
const totalCount = document.querySelector("#total-count");
const passCount = document.querySelector("#pass-count");
const reviewCount = document.querySelector("#review-count");

let selectedFiles = [];

const sampleLabels = {
  bevi: {
    brand: "BEVI",
    classType: "Skin Contact White Wine",
    abv: "11% BY VOL",
    netContents: "1 L",
    producer: "Cellar Wines Distributing Inc",
    origin: "Italy",
    text: `BEVI
Bianco Veneto
Indicazione Geografica Tipica
SKIN CONTACT WHITE WINE
GOVERNMENT WARNING: (1) ACCORDING TO THE SURGEON GENERAL, WOMEN SHOULD NOT DRINK ALCOHOLIC BEVERAGES DURING PREGNANCY BECAUSE OF THE RISK OF BIRTH DEFECTS. (2) CONSUMPTION OF ALCOHOLIC BEVERAGES IMPAIRS YOUR ABILITY TO DRIVE A CAR OR OPERATE MACHINERY, AND MAY CAUSE HEALTH PROBLEMS.
IMPORTED BY: Cellar Wines Distributing Inc
Southold, NY 11971
BOTTLED BY: V.I.T.O. S.R.L. TREBASELEGHE ITALIA
NET CONT. 1 L
ALC. 11% BY VOL
PRODUCT OF ITALY
CONTAINS SULFITES`,
  },
  vida: {
    brand: "DEL MAGUEY VIDA",
    classType: "Mezcal Artesanal",
    abv: "40% ALC BY VOL",
    netContents: "750 ml",
    producer: "Del Maguey Co",
    origin: "Mexico",
    text: `DEL MAGUEY VIDA
De San Luis Del Rio
Mezcal Artesanal
Hecho en Mexico
100% Maguey Espadin
Mezcal Artesanal Blanco
Imported by Del Maguey Co, New York, NY
Denominacion de Origen Protegida
40% ALC BY VOL
750 ml
Vida de Muertos
GOVERNMENT WARNING: (1) ACCORDING TO THE SURGEON GENERAL, WOMEN SHOULD NOT DRINK ALCOHOLIC BEVERAGES DURING PREGNANCY BECAUSE OF THE RISK OF BIRTH DEFECTS. (2) CONSUMPTION OF ALCOHOLIC BEVERAGES IMPAIRS YOUR ABILITY TO DRIVE A CAR OR OPERATE MACHINERY, AND MAY CAUSE HEALTH PROBLEMS.
www.responsibility.org
GOB. MAGUEY CO. 1995 2022`,
  },
};

function normalize(value) {
  return value
    .toLowerCase()
    .replace(/[^\w.%/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function hasValue(haystack, needle) {
  if (!needle.trim()) return null;
  return normalize(haystack).includes(normalize(needle));
}

function parsePercent(value) {
  const match = value.match(/(\d+(?:\.\d+)?)\s*%/);
  return match ? Number(match[1]) : null;
}

function checkAlcoholContent(text, expected) {
  const expectedPercent = parsePercent(expected);
  const labelPercent = parsePercent(text);

  if (!expected.trim()) {
    return buildCheck("ABV", "warn", "No expected alcohol content entered.");
  }

  if (hasValue(text, expected)) {
    return buildCheck("ABV", "pass", "Exact alcohol-content text found.");
  }

  if (expectedPercent !== null && labelPercent !== null) {
    const delta = Math.abs(expectedPercent - labelPercent);
    if (delta <= 0.15) {
      return buildCheck("ABV", "pass", `Alcohol percentage matches within tolerance (${labelPercent}%).`);
    }
    return buildCheck("ABV", "fail", `Expected ${expectedPercent}%, found ${labelPercent}%.`);
  }

  return buildCheck("ABV", "fail", "Could not confirm alcohol content on the label.");
}

function checkWarning(text) {
  const normalizedText = normalize(text);
  const normalizedWarning = normalize(STANDARD_WARNING);
  const hasWarning = normalizedText.includes(normalizedWarning);
  const hasAllCapsLead = text.includes("GOVERNMENT WARNING:");

  if (hasWarning && hasAllCapsLead) {
    return buildCheck("Warning", "pass", "Standard government warning text found.");
  }

  if (normalizedText.includes("government warning")) {
    return buildCheck("Warning", "fail", "Warning appears present but does not match required text or capitalization.");
  }

  return buildCheck("Warning", "fail", "Government warning not found.");
}

function buildCheck(label, status, detail) {
  return { label, status, detail };
}

function compareText(text) {
  const checks = [
    checkPlainField("Brand", text, fields.brand.value),
    checkPlainField("Class/type", text, fields.classType.value),
    checkAlcoholContent(text, fields.abv.value),
    checkPlainField("Net contents", text, fields.netContents.value),
    checkPlainField("Producer", text, fields.producer.value),
    checkPlainField("Origin", text, fields.origin.value),
    checkWarning(text),
  ];

  const failures = checks.filter((check) => check.status === "fail").length;
  const warnings = checks.filter((check) => check.status === "warn").length;
  const status = failures > 0 ? "fail" : warnings > 0 ? "warn" : "pass";
  return { checks, status };
}

function checkPlainField(label, text, expected) {
  const result = hasValue(text, expected);

  if (result === null) {
    return buildCheck(label, "warn", `No expected ${label.toLowerCase()} entered.`);
  }

  if (result) {
    return buildCheck(label, "pass", `Expected ${label.toLowerCase()} found.`);
  }

  return buildCheck(label, "fail", `Expected "${expected}" was not found.`);
}

async function extractText(file) {
  if (!window.Tesseract) {
    throw new Error("OCR library did not load. Paste label text to review without OCR.");
  }

  const result = await window.Tesseract.recognize(file, "eng", {
    logger: (message) => {
      if (message.status === "recognizing text") {
        const progress = Math.round(message.progress * 100);
        statusPill.textContent = `OCR ${progress}%`;
      }
    },
  });

  return result.data.text;
}

function imageUrl(file) {
  return file ? URL.createObjectURL(file) : "";
}

function renderCards(items) {
  results.innerHTML = "";
  items.forEach((item) => results.appendChild(createResultCard(item)));

  totalCount.textContent = String(items.length);
  passCount.textContent = String(items.filter((item) => item.review.status === "pass").length);
  reviewCount.textContent = String(items.filter((item) => item.review.status !== "pass").length);
}

function createResultCard(item) {
  const article = document.createElement("article");
  article.className = "result-card";

  if (item.preview) {
    const img = document.createElement("img");
    img.className = "label-preview";
    img.src = item.preview;
    img.alt = item.name;
    article.appendChild(img);
  } else {
    const placeholder = document.createElement("div");
    placeholder.className = "label-preview";
    article.appendChild(placeholder);
  }

  const body = document.createElement("div");
  body.className = "result-body";

  const title = document.createElement("div");
  title.className = "result-title";
  title.innerHTML = `<h3 class="font-sans-md">${escapeHtml(item.name)}</h3><span class="${tagClassForStatus(item.review.status)}">${labelForStatus(item.review.status)}</span>`;
  body.appendChild(title);

  const checks = document.createElement("div");
  checks.className = "checks";
  item.review.checks.forEach((check) => {
    const row = document.createElement("div");
    row.className = `check-row ${check.status}`;
    row.innerHTML = `<strong>${escapeHtml(check.label)}</strong><span>${escapeHtml(check.detail)}</span>`;
    checks.appendChild(row);
  });
  body.appendChild(checks);

  const text = document.createElement("div");
  text.className = "ocr-text";
  text.textContent = item.text.trim() || "No text extracted.";
  body.appendChild(text);

  article.appendChild(body);
  return article;
}

function labelForStatus(status) {
  if (status === "pass") return "Pass";
  if (status === "warn") return "Needs data";
  return "Review";
}

function tagClassForStatus(status) {
  if (status === "pass") return "usa-tag bg-green text-white";
  if (status === "warn") return "usa-tag bg-gold text-ink";
  return "usa-tag bg-red text-white";
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => {
    const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return entities[char];
  });
}

async function runReview() {
  runButton.disabled = true;
  statusPill.textContent = "Reviewing";

  try {
    const items = [];
    const pasted = manualText.value.trim();

    for (const file of selectedFiles) {
      statusPill.textContent = "Starting OCR";
      const text = await extractText(file);
      items.push({
        name: file.name,
        preview: imageUrl(file),
        text,
        review: compareText(text),
      });
    }

    if (pasted) {
      items.push({
        name: selectedFiles.length ? "Pasted text" : "Manual review",
        preview: "",
        text: pasted,
        review: compareText(pasted),
      });
    }

    if (!items.length) {
      throw new Error("Upload an image or paste label text before reviewing.");
    }

    renderCards(items);
    statusPill.textContent = "Complete";
  } catch (error) {
    statusPill.textContent = "Needs input";
    results.innerHTML = `<div class="usa-alert usa-alert--warning"><div class="usa-alert__body"><h3 class="usa-alert__heading">Review could not run</h3><p class="usa-alert__text">${escapeHtml(error.message)}</p></div></div>`;
  } finally {
    runButton.disabled = false;
  }
}

fileInput.addEventListener("change", () => {
  selectedFiles = Array.from(fileInput.files || []);
  statusPill.textContent = selectedFiles.length ? `${selectedFiles.length} selected` : "Ready";
});

["dragenter", "dragover"].forEach((eventName) => {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.add("is-dragging");
  });
});

["dragleave", "drop"].forEach((eventName) => {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.remove("is-dragging");
  });
});

dropZone.addEventListener("drop", (event) => {
  selectedFiles = Array.from(event.dataTransfer.files || []).filter((file) => file.type.startsWith("image/"));
  statusPill.textContent = selectedFiles.length ? `${selectedFiles.length} selected` : "Ready";
});

function loadSelectedSample() {
  const sample = sampleLabels[sampleLabel.value] || sampleLabels.bevi;
  fields.brand.value = sample.brand;
  fields.classType.value = sample.classType;
  fields.abv.value = sample.abv;
  fields.netContents.value = sample.netContents;
  fields.producer.value = sample.producer;
  fields.origin.value = sample.origin;
  manualText.value = sample.text;
}

loadSample.addEventListener("click", loadSelectedSample);

runButton.addEventListener("click", runReview);
