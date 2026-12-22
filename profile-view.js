(function (root, factory) {
  const view = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = view;
  else root.LaniProfileView = view;
})(typeof window !== "undefined" ? window : globalThis, () => {
  const escape = (value) =>
    String(value).replace(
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
  const name = (p) =>
    `${p.brand} ${p.family === "LivIng" ? "LivIng " : p.family === "CT 70" ? "CT " : ""}${p.model}`;
  const path = (p) => `profilet/${p.id}.html`;
  const arrow = (back = false) =>
    `<svg class="vector-arrow" viewBox="0 0 24 24" aria-hidden="true"${back ? ' style="transform:rotate(180deg)"' : ""}><path d="M3 12h18m-7-7 7 7-7 7"/></svg>`;
  // Technical terms share the source values and units in profiles-data.js.
  // Each entry holds the Macedonian and German copy, in that order.
  const terms = {
    "Centre seal": ["Средишна заптивка", "Mitteldichtung"],
    "Rebate seal": ["Налегнувачка заптивка", "Anschlagdichtung"],
    "MD centre sealing": ["Средишно заптивање MD", "MD-Mitteldichtung"],
    "AS rebate sealing": ["Заптивање на налегнување AS", "AS-Anschlagdichtung"],
    "AD rebate sealing": ["Заптивање на налегнување AD", "AD-Anschlagdichtung"],
    "Glazing and hardware specified for the configuration": ["Застаклување и оков според конфигурацијата", "Verglasung und Beschläge je nach Ausführung"],
    "System depth": ["Длабочина на системот", "Bautiefe"],
    Material: ["Материјал", "Material"],
    Sealing: ["Заптивање", "Dichtungssystem"],
    "technical data": ["технички податоци", "Technische Daten"],
    "Profile cutaway": ["Пресек на профилот", "Profilquerschnitt"],
    "Enlarge photo": ["Зголеми слика", "Bild vergrößern"],
    "Family reference": ["Приказ на серијата", "Beispiel der Baureihe"],
    "Key characteristics": ["Главни карактеристики", "Merkmale"],
    "Technical information": ["Технички податоци", "Technische Daten"],
    "Additional parameters": ["Дополнителни параметри", "Weitere technische Daten"],
    "Values depend on glazing, dimensions and configuration. Uf describes the frame, not the complete window.": [
      "Вредностите зависат од застаклувањето, димензиите и конфигурацијата. Uf се однесува само на рамката. За целиот прозорец важи Uw.",
      "Die Werte hängen von der Verglasung, den Abmessungen und der Ausführung ab. Uf gilt für den Rahmen, Uw für das gesamte Fenster.",
    ],
    "Request a quote": ["Побарајте понуда", "Angebot anfragen"],
    "MD centre sealing · 3 sealing levels": ["Средишна заптивка MD · 3 нивоа на заптивање", "Mitteldichtung MD · 3 Dichtungs\u00adebenen"],
    "Weldable EPDM gaskets": ["EPDM заптивки што може да се заваруваат", "Schweißbare EPDM-Dichtungen"],
    "Double or triple glazing": ["Двојно или тројно застаклување", "Zwei- oder Dreifach\u00adverglasung"],
    "Frame Uf (≥)": ["Uf на рамката (≥)", "Uf des Rahmens (≥)"],
    "Glazing thickness": ["Дебелина на стаклопакетот", "Verglasungs\u00adstärke"],
    "Maximum sound reduction Rwp": ["Максимална звучна изолација Rwp", "Maximales Schall\u00addämm\u00admaß Rwp"],
    "Air permeability": ["Про\u00adпустливост на воздух", "Luft\u00addurchlässig\u00adkeit"],
    "Class 4": ["Класа 4", "Klasse 4"],
    Watertightness: ["Водонепро\u00adпустливост", "Schlagregen\u00addichtheit"],
    "Class 9A": ["Класа 9A", "Klasse 9A"],
    "Burglary resistance": ["Отпорност на провала", "Einbruch\u00adhemmung"],
    "Up to RC2": ["До RC2", "Bis RC2"],
    "Minimum face width": ["Минимална видлива ширина", "Minimale Ansichts\u00adbreite"],
    "Maximum vent width": ["Максимална ширина на крилото", "Maximale Flügelbreite"],
    "Maximum vent height": ["Максимална висина на крилото", "Maximale Flügelhöhe"],
    "Wind load resistance": ["Отпорност на ветер", "Widerstand gegen Windlast"],
    "Class C5/B5": ["Класа C5/B5", "Klasse C5/B5"],
    "CE marking · as listed in the reference": ["CE ознака според изворот", "CE-Kennzeichnung laut Quelle"],
    Yes: ["Да", "Ja"],
    "Frame Uf · reference value": ["Uf на рамката · референтна вредност", "Uf des Rahmens · Referenzwert"],
    "Frame Uf · reference": ["Uf на рамката · референтна вредност", "Uf des Rahmens · Referenzwert"],
    "Sound reduction · maximum": ["Максимална звучна изолација", "Maximales Schall\u00addämm\u00admaß"],
    "AD · 2 sealing levels": ["AD · 2 нивоа на заптивање", "AD · 2 Dichtungs\u00adebenen"],
    "Seals at the frame and sash rebates": ["Заптивки на рамката и на крилото", "Anschlagdichtungen an Rahmen und Flügel"],
    "Reinforcement and glazing specified for the configuration": ["Зајакнување и застаклување според конфигурацијата", "Verstärkung und Verglasung je nach Ausführung"],
    "Insulating chambers": ["Изолациски комори", "Isolier\u00adkammern"],
    "Sealing levels": ["Нивоа на заптивање", "Dichtungs\u00adebenen"],
    "MD · 3 sealing levels": ["MD · 3 нивоа на заптивање", "MD · 3 Dichtungs\u00adebenen"],
    "Additional centre gasket": ["Дополнителна средишна заптивка", "Zusätzliche Mitteldichtung"],
    "Maximum glazing thickness · reference": ["Максимална дебелина на стаклопакетот · референтна вредност", "Maximale Verglasungs\u00adstärke · Referenzwert"],
    "LivIng 82 family · reference view, not an AS-specific cutaway": ["Пример од серијата LivIng 82. Приказот е за целата серија и не го прикажува конкретниот пресек AS.", "Beispiel der Baureihe LivIng 82. Der genaue AS-Querschnitt kann abweichen."],
    "Schüco LivIng 82 family: manufacturer reference view": ["Серија Schüco LivIng 82, приказ од производителот", "Herstellerabbildung der Baureihe Schüco LivIng 82"],
    "Corona family · reference view": ["Серија Corona · пример", "Beispiel der Baureihe Corona"],
    "Schüco Corona family: manufacturer reference view": ["Серија Schüco Corona, приказ од производителот", "Herstellerabbildung der Baureihe Schüco Corona"],
    "70 mm nominal depth": ["Основна длабочина 70 mm", "70 mm Bautiefe"],
  };
  function translate(sq, eng, lang) {
    if (lang === "sq") return sq;
    if (lang === "en") return eng;
    const term = terms[eng];
    if (term) return term[lang === "mk" ? 0 : 1];
    const dims = /^(\d+) chambers · (\d+) mm depth$/.exec(eng);
    if (dims) return lang === "mk"
      ? `${dims[1]} комори · длабочина ${dims[2]} mm`
      : `${dims[1]} Kammern · ${dims[2]} mm Bautiefe`;
    // Numerical values use a decimal comma in Albanian, Macedonian and German.
    return sq;
  }
  function describe(p, lang) {
    if (lang === "sq" || lang === "en") return p.description[lang === "sq" ? 0 : 1];
    const md = p.seal === "MD";
    return lang === "mk"
      ? `${name(p)} е ПВЦ профил со длабочина од ${p.depth} mm и ${md ? "средишна заптивка" : "заптивки на рамката и на крилото"}. Погледнете ги техничките податоци и побарајте понуда.`
      : `${name(p)} ist ein PVC-Profil mit ${p.depth} mm Bautiefe und ${md ? "Mitteldichtung" : "Anschlagdichtung"}. Technische Daten ansehen und ein Angebot anfragen.`;
  }
  const collectionDescription = lang => ({
    sq: "Profilet e tjera PVC Schüco dhe Kömmerling, me foto, karakteristika dhe parametra teknikë, të paraqitura me radhë.",
    en: "More Schüco and Kömmerling PVC profiles with images, key features and technical data.",
    mk: "Други ПВЦ профили од Schüco и Kömmerling со фотографии, карактеристики и технички податоци.",
    de: "Weitere PVC-Profile von Schüco und Kömmerling mit Bildern, Merkmalen und technischen Daten.",
  })[lang];
  function render(
    p,
    {
      en = false,
      lang = en ? "en" : "sq",
      active = true,
      assetPrefix = "",
      quoteHref = "#oferte",
      technicalOpen = true,
      heading = "h3",
    } = {},
  ) {
    const text = (sq, eng) => translate(sq, eng, lang);
    const fullName = name(p),
      label = escape(fullName),
      seal =
        p.seal === "MD"
          ? text("Vulosje qendrore", "Centre seal")
          : text("Vulosje në ndalesë", "Rebate seal");
    const highlights = p.highlights || [
      [
        p.seal === "MD"
          ? "Vulosje qendrore MD"
          : `Vulosje në ndalesë ${p.seal}`,
        p.seal === "MD" ? "MD centre sealing" : `${p.seal} rebate sealing`,
      ],
      [`Thellësi bazë ${p.depth} mm`, `${p.depth} mm nominal depth`],
      [
        "Xhami dhe mekanizmi sipas konfigurimit",
        "Glazing and hardware specified for the configuration",
      ],
    ];
    const rows = p.compactTechnical || [
      ["Thellësia e sistemit", "System depth", `${p.depth} mm`],
      ["Materiali", "Material", "PVC-U"],
      ["Hermetizimi", "Sealing", `${p.seal} · ${seal}`],
    ];
    const table = (data) =>
      `<table class="profile-technical-table"><caption class="sr-only">${label} — ${text("të dhëna teknike", "technical data")}</caption><tbody>${data.map((r) => `<tr><th scope="row">${escape(text(r[0], r[1]))}</th><td>${escape(r[3] ? text(r[2], r[3]) : r[2])}</td></tr>`).join("")}</tbody></table>`;
    const family = p.imageScope === "family-reference";
    const photoAlt = p.imageAlt
      ? text(...p.imageAlt)
      : `${text("Prerja e profilit", "Profile cutaway")}: ${fullName}`;
    const photo = p.image
      ? `<button class="profile-cutaway-button" data-gallery="${assetPrefix}images/${escape(p.image)}" aria-label="${text("Zmadho foton", "Enlarge photo")}: ${label}"><img class="profile-cutaway" src="${assetPrefix}images/${escape(p.image)}" data-photo-scope="${p.imageScope || "existing-catalogue"}" alt="${escape(photoAlt)}" loading="lazy"><span class="cutaway-zoom">${family ? text("Pamje familjeje", "Family reference") : text("Zmadho foton", "Enlarge photo")} ${arrow()}</span></button>`
      : `<div class="profile-model-label"><strong>${label}</strong></div>`;
    const headingTag = ["h1", "h2", "h3"].includes(heading) ? heading : "h3";
    const title = headingTag === "h1"
      ? label
      : `<a class="profile-link" href="${escape(assetPrefix + path(p))}">${label}</a>`;
    return `<article class="profile-card profile-detail" id="profile-${p.id}" ${active ? "" : "hidden"} aria-labelledby="title-${p.id}"><div class="profile-detail-heading"><span class="profile-type">${escape(p.brand)} / PVC-U</span><${headingTag} id="title-${p.id}">${title}</${headingTag}></div><div class="profile-detail-grid"><figure class="profile-cutaway-figure">${photo}<figcaption>${family ? escape(text(...p.imageCaption)) : label + " · " + text("Prerja e profilit", "Profile cutaway")}</figcaption></figure><div class="profile-detail-copy"><h4>${text("Karakteristikat kryesore", "Key characteristics")}</h4><ul class="profile-feature-list">${highlights.map((f) => `<li>${escape(text(...f))}</li>`).join("")}</ul><details class="profile-technical" ${technicalOpen ? "open" : ""} aria-label="${text("Informacion teknik", "Technical information")}: ${label}"><summary><span>${text("Informacion teknik", "Technical information")}</span><span>+</span></summary>${table(rows)}${p.extraTechnical ? `<details class="profile-extra"><summary>${text("Parametrat e tjerë", "Additional parameters")}<span>+</span></summary>${table(p.extraTechnical)}</details>` : ""}<p class="profile-reference-note">${text("Vlerat varen nga xhami, përmasat dhe konfigurimi. Uf i përket kornizës, jo dritares së plotë.", "Values depend on glazing, dimensions and configuration. Uf describes the frame, not the complete window.")}</p></details><div class="profile-detail-actions"><a class="profile-quote" href="${escape(quoteHref)}" data-profile-quote="${p.id}">${text("Kërko ofertë", "Request a quote")}<span>${arrow()}</span></a></div></div></div></article>`;
  }
  return { name, path, render, arrow, escape, describe, collectionDescription };
});
