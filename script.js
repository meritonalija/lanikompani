const $ = (selector) => document.querySelector(selector);
$("#facadeQuote").addEventListener("click", () => {
  $("#userService").value = "Fasada";
});
const menu = $(".menu-toggle");
const nav = $("#navigation");
function closeMenu() {
  menu.setAttribute("aria-expanded", "false");
  nav.classList.remove("open");
  document.body.classList.remove("menu-open");
}
menu.addEventListener("click", () => {
  const open = menu.getAttribute("aria-expanded") !== "true";
  menu.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("open", open);
  document.body.classList.toggle("menu-open", open);
});
nav
  .querySelectorAll("a")
  .forEach((a) => a.addEventListener("click", closeMenu));
document.addEventListener("keydown", (e) => {
  if (!e.defaultPrevented && e.key === "Escape" && nav.classList.contains("open")) {
    closeMenu();
    menu.focus();
  }
});
matchMedia("(min-width: 801px)").addEventListener("change", (e) => {
  if (e.matches) closeMenu();
});

// Accept local numbers and international formats used by clients abroad.
const phone = $("#userPhone");
const phoneError = $("#phoneError");
function hasPhoneFormat(value) {
  const input = value.trim();
  if (!/^\+?[\d()\s./-]+$/.test(input)) return false;
  const compact = input.replace(/[\s./-]/g, "");
  if (!/^\+?(?:\d|\(\d+\))+$/.test(compact)) return false;
  const number = compact.replace(/[()]/g, "");
  const digits = number.replace(/^(\+|00)/, "");
  if (!/^\d{8,15}$/.test(digits) || /^(\d)\1+$/.test(digits)) return false;
  if (number.startsWith("+") || number.startsWith("00")) {
    if (digits.startsWith("389")) return /^3890?[1-9]\d{7}$/.test(digits);
    return !digits.startsWith("0");
  }
  return !number.startsWith("0") || /^0[1-9]\d{7}$/.test(number);
}
function checkPhone(showError) {
  const valid = hasPhoneFormat(phone.value);
  phone.setCustomValidity(valid ? "" : phoneError.textContent);
  phoneError.hidden = valid || !showError;
  if (phoneError.hidden) phone.removeAttribute("aria-invalid");
  else phone.setAttribute("aria-invalid", "true");
  return valid;
}
phone.addEventListener("input", () => checkPhone(!phoneError.hidden));
phone.addEventListener("change", () => checkPhone(true));
phone.addEventListener("blur", () => checkPhone(!!phone.value || !phoneError.hidden));
phone.addEventListener("invalid", () => checkPhone(true));
document.addEventListener("languagechange", () => checkPhone(!phoneError.hidden));

$("#inquiryForm").addEventListener("submit", (e) => {
  e.preventDefault();
  if (!checkPhone(true)) {
    phone.focus();
    return;
  }
  const lang = document.documentElement.lang;
  const value = (id) => {
    const field = $("#" + id);
    if (field.value && field.tagName === "SELECT")
      return field.selectedOptions[0].textContent.trim();
    return field.value.trim();
  };
  const subject = LaniLocale.text("quote_subject");
  const fields = lang === "mk" || lang === "de"
    ? ["name","phone","city","service","width","height","notes","quantity","finish","glazing","project_type"]
        .map(key => LaniLocale.text(key).replace(/\s*\*$/, ""))
    : lang === "en" ? [
        "Name",
        "Phone",
        "City",
        "System",
        "Width (cm)",
        "Height (cm)",
        "Notes",
        "Quantity",
        "Finish",
        "Glazing",
        "Project type",
      ]
    : [
        "Emri",
        "Telefoni",
        "Qyteti",
        "Sistemi",
        "Gjerësia (cm)",
        "Lartësia (cm)",
        "Shënime",
        "Numri i njësive",
        "Ngjyra",
        "Xhami",
        "Lloji i projektit",
      ];
  const ids = [
    "userName",
    "userPhone",
    "userCity",
    "userService",
    "userWidth",
    "userHeight",
    "userNotes",
    "userQuantity",
    "userFinish",
    "userGlazing",
    "userProject",
  ];
  const message =
    subject.toUpperCase() +
    " — LANI KOMPANI\n\n" +
    ids.map((id, i) => fields[i] + ": " + (value(id) || "—")).join("\n");
  if (e.submitter?.dataset.channel === "email") {
    location.href =
      "mailto:lanikompani5@gmail.com?subject=" +
      encodeURIComponent(
        subject + ": " + value("userName"),
      ) +
      "&body=" +
      encodeURIComponent(message);
  } else {
    window.open(
      "https://wa.me/38971442821?text=" + encodeURIComponent(message),
      "_blank",
      "noopener,noreferrer",
    );
  }
});
$("#year").textContent = new Date().getFullYear();

// Keep existing product links working after the redesign.
function handleLegacyLink() {
  const pvcLinks = {
    "#pvc-schuco": "schuco-living-md",
    "#pvc-kommerling": "kommerling-76-md",
  };
  if (location.hash.startsWith("#profile-")) {
    window.revealProfile(location.hash.slice("#profile-".length));
    return;
  }
  if (pvcLinks[location.hash]) {
    window.revealProfile(pvcLinks[location.hash]);
    return;
  }
  if (location.hash === "#fasada-strukturale") {
    $("#sistemet").scrollIntoView({ behavior: "instant" });
  } else if (
    location.hash === "#sliding-systems" ||
    location.hash === "#roleta-alumini"
  ) {
    $("#userService").value =
      location.hash === "#sliding-systems" ? "Panorama" : "Roleta / Alubond";
    $("#oferte").scrollIntoView({ behavior: "instant" });
  } else {
    const sections = { "#per-ne": "#filozofia", "#portfolio": "#koleksioni" };
    if (sections[location.hash])
      $(sections[location.hash]).scrollIntoView({ behavior: "instant" });
  }
}
addEventListener("hashchange", handleLegacyLink);
handleLegacyLink();

// Draw interface arrows as SVG, independent of installed system fonts.
function decorateArrows() {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (
      /[↗↘↑↓←→]/.test(node.textContent) &&
      !node.parentElement.closest("script,style,textarea,option,svg")
    )
      nodes.push(node);
  }
  const paths = {
    "↗": "M5 19 19 5M5 5h14v14",
    "↘": "M5 5 19 19M5 19h14V5",
    "↑": "M12 21V3M5 10l7-7 7 7",
    "↓": "M12 3v18M5 14l7 7 7-7",
    "←": "M21 12H3m7-7-7 7 7 7",
    "→": "M3 12h18m-7-7 7 7-7 7",
  };
  nodes.forEach((node) => {
    const fragment = document.createDocumentFragment();
    node.textContent.split(/([↗↘↑↓←→])/).forEach((part) => {
      if (!paths[part]) {
        fragment.append(document.createTextNode(part));
        return;
      }
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("class", "vector-arrow");
      svg.setAttribute("aria-hidden", "true");
      const path = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "path",
      );
      path.setAttribute("d", paths[part]);
      svg.append(path);
      fragment.append(svg);
    });
    node.replaceWith(fragment);
  });
}
document.addEventListener("languagechange", decorateArrows);
document.addEventListener("catalogrender", decorateArrows);
decorateArrows();
