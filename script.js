// =====================================================
// 1. THE DATA  (change these to suit any business)
// =====================================================
const GRADES = {
  "4-7": { label: "Grade 4 to 7", price: 150 },
  "8-11": { label: "Grade 8 to 11", price: 200 },
  "12": { label: "Grade 12 (Matric)", price: 250 },
};

const WEEKDAY_SLOTS = ["14:00", "15:00", "16:00", "17:00"];
const SATURDAY_SLOTS = ["09:00", "10:00", "11:00", "12:00"];
const DAYS_AHEAD = 60; // how far ahead people may book
const WHATSAPP_NUMBER = "27820000000"; // sample number: replace with a real one

// =====================================================
// 2. THE RULES  (small functions that check things)
// =====================================================

// Make a date text like "2026-11-26" using the local date
function toDateString(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// Turn "2026-11-26" into a real date (local time)
function parseDate(text) {
  const [y, m, d] = text.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function addDays(dateText, days) {
  const date = parseDate(dateText);
  date.setDate(date.getDate() + days);
  return toDateString(date);
}

// Which times can be booked on this day?
function getSlots(dateText) {
  if (!dateText) return [];
  const day = parseDate(dateText).getDay(); // 0 = Sunday, 6 = Saturday
  if (day === 0) return [];
  if (day === 6) return SATURDAY_SLOTS;
  return WEEKDAY_SLOTS;
}

// South African cell numbers: 0821234567 or +27821234567
function isValidPhone(text) {
  const cleaned = text.replace(/[\s-]/g, "");
  return /^(\+27|0)[1-9]\d{8}$/.test(cleaned);
}

function isValidEmail(text) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);
}

function checkDate(dateText, todayText) {
  if (!dateText) return "Please choose a date.";
  if (dateText < todayText) return "Please choose today or a day in the future.";
  if (dateText > addDays(todayText, DAYS_AHEAD)) return `Please choose a date within the next ${DAYS_AHEAD} days.`;
  if (getSlots(dateText).length === 0) return "We are closed on Sundays. Please choose another day.";
  return "";
}

// Returns an object with one message for every field that is wrong
function validateBooking(values, todayText) {
  const errors = {};

  if (values.name.trim().length < 2) errors.name = "Please enter your full name.";

  if (!values.phone.trim()) errors.phone = "Please enter your cell number.";
  else if (!isValidPhone(values.phone)) errors.phone = "Enter a valid number, like 082 123 4567.";

  if (values.email.trim() && !isValidEmail(values.email.trim())) errors.email = "That email does not look right.";

  if (!values.grade) errors.grade = "Please choose a grade.";
  if (!values.subject) errors.subject = "Please choose a subject.";
  if (!values.lessonType) errors.lessonType = "Please choose online or at home.";

  const dateError = checkDate(values.date, todayText);
  if (dateError) errors.date = dateError;

  if (!dateError) {
    if (!values.time) errors.time = "Please choose a time.";
    else if (!getSlots(values.date).includes(values.time)) errors.time = "That time is not available on this day.";
  }

  if (!values.consent) errors.consent = "Please tick the box so we can contact you.";

  return errors;
}

function formatRand(amount) {
  return "R" + amount.toLocaleString("en-ZA");
}

function formatDateNice(dateText) {
  return parseDate(dateText).toLocaleDateString("en-ZA", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

// --- DOM ---
// =====================================================
// 3. THE PAGE  (connect the rules to the form)
// =====================================================
const form = document.getElementById("booking-form");
const successBox = document.getElementById("booking-success");
const dateInput = document.getElementById("date");
const timeSelect = document.getElementById("time");
const summaryList = document.getElementById("summary-list");
const whatsappBtn = document.getElementById("whatsapp-btn");
const newBookingBtn = document.getElementById("new-booking-btn");
const navToggle = document.getElementById("nav-toggle");
const navMenu = document.getElementById("nav-menu");

const FIELDS = ["name", "phone", "email", "grade", "subject", "lessonType", "date", "time", "consent"];

// Date limits: today up to 60 days ahead
const today = toDateString(new Date());
dateInput.min = today;
dateInput.max = addDays(today, DAYS_AHEAD);

function readForm() {
  const data = new FormData(form);
  return {
    name: data.get("name") || "",
    phone: data.get("phone") || "",
    email: data.get("email") || "",
    grade: data.get("grade") || "",
    subject: data.get("subject") || "",
    lessonType: data.get("lessonType") || "",
    date: data.get("date") || "",
    time: data.get("time") || "",
    notes: (data.get("notes") || "").trim(),
    consent: form.elements.consent.checked,
  };
}

function showError(field, message) {
  const box = document.getElementById("err-" + field);
  if (box) box.textContent = message || "";
  const input = form.elements[field];
  if (input && input.setAttribute && field !== "lessonType") {
    if (message) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
  }
}

function clearErrors() {
  FIELDS.forEach((field) => showError(field, ""));
}

// Fill the time list for the chosen date
function updateTimes() {
  const slots = getSlots(dateInput.value);
  const previous = timeSelect.value;
  timeSelect.innerHTML = "";

  if (!dateInput.value) {
    timeSelect.add(new Option("Choose a date first", ""));
    timeSelect.disabled = true;
    return;
  }
  if (slots.length === 0) {
    timeSelect.add(new Option("No times on this day", ""));
    timeSelect.disabled = true;
    return;
  }
  timeSelect.add(new Option("Choose a time", ""));
  slots.forEach((slot) => timeSelect.add(new Option(slot, slot)));
  timeSelect.disabled = false;
  if (slots.includes(previous)) timeSelect.value = previous;
}

dateInput.addEventListener("change", () => {
  updateTimes();
  showError("date", checkDate(dateInput.value, today));
  showError("time", "");
});

// Remove a field's error as soon as the person fixes it
form.addEventListener("input", (event) => {
  const field = event.target.name;
  if (field && field !== "date") showError(field, "");
});
form.addEventListener("change", (event) => {
  if (event.target.name === "lessonType") showError("lessonType", "");
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  clearErrors();

  const values = readForm();
  const errors = validateBooking(values, today);
  const fieldsWithErrors = Object.keys(errors);

  if (fieldsWithErrors.length > 0) {
    fieldsWithErrors.forEach((field) => showError(field, errors[field]));
    const first = FIELDS.find((field) => errors[field]);
    const target = first === "lessonType" ? form.querySelector('input[name="lessonType"]') : form.elements[first];
    if (target) target.focus();
    return;
  }

  showSuccess(values);
});

function showSuccess(values) {
  const grade = GRADES[values.grade];
  const rows = [
    ["Name", values.name.trim()],
    ["Cell number", values.phone.trim()],
    ["Grade", grade.label],
    ["Subject", values.subject],
    ["Lesson", values.lessonType],
    ["Date", formatDateNice(values.date)],
    ["Time", values.time],
    ["Price", formatRand(grade.price) + " per hour"],
  ];

  summaryList.innerHTML = "";
  rows.forEach(([label, value]) => {
    const li = document.createElement("li");
    const a = document.createElement("span");
    const b = document.createElement("span");
    a.textContent = label;
    b.textContent = value;
    li.append(a, b);
    summaryList.appendChild(li);
  });

  const message =
    `Hi BrightPath, I would like to request a lesson.\n\n` +
    rows.map(([label, value]) => `${label}: ${value}`).join("\n") +
    (values.notes ? `\nNotes: ${values.notes}` : "");
  whatsappBtn.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

  document.getElementById("success-title").textContent = `Thank you, ${values.name.trim().split(" ")[0]}!`;
  form.hidden = true;
  successBox.hidden = false;
  document.getElementById("success-title").focus();
}

newBookingBtn.addEventListener("click", () => {
  form.reset();
  clearErrors();
  updateTimes();
  successBox.hidden = true;
  form.hidden = false;
  form.elements.name.focus();
});

// Mobile menu
navToggle.addEventListener("click", () => {
  const open = navMenu.classList.toggle("open");
  navToggle.setAttribute("aria-expanded", open);
  navToggle.textContent = open ? "Close" : "Menu";
});
navMenu.addEventListener("click", (event) => {
  if (event.target.tagName === "A") {
    navMenu.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.textContent = "Menu";
  }
});

updateTimes();
