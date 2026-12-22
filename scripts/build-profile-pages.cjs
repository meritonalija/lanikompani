const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const profiles = require(path.join(root, "profiles-data.js"));
const view = require(path.join(root, "profile-view.js"));
const escape = view.escape;
const home = "../index.html#profilet";
// Use the same language picker in the homepage and every static profile.
const headerSource = fs.readFileSync(path.join(root, "index.html"), "utf8");
const languages = headerSource.match(/<details class="languages">[\s\S]*?<\/details>/)[0];
const brand = `<a class="wordmark" href="../index.html"><img src="../images/logo.png" alt="" width="44" height="44"><span>LANI <b>KOMPANI</b><small data-i18n="brand_line">DYER · DRITARE · FASADA</small></span></a>`;
fs.mkdirSync(path.join(root, "profilet"), { recursive: true });
// Preview data must be in the static HTML, including for clients without JS.
function socialMeta(title, description, route, image, alt) {
  const origin = "https://www.lanikompani.com/";
  const url = origin + "images/share/" + image + ".jpg";
  return `
<meta property="og:site_name" content="LANI KOMPANI">
<meta property="og:type" content="website">
<meta property="og:locale" content="sq_MK">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:url" content="${origin}${route}">
<meta property="og:image" content="${url}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${escape(alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${url}">
<meta name="twitter:image:alt" content="${escape(alt)}">
`;
}
let collectionHtml;
profiles.forEach((profile, index) => {
  const name = view.name(profile);
  const previous = profiles[index - 1],
    next = profiles[index + 1];
  const pager = (model, back) =>
    `<a href="${model ? "../" + view.path(model) : home}" class="${back ? "profile-previous" : "profile-next"}">${back ? view.arrow(true) : ""}<span><small data-i18n="${back ? "previous_profile" : "next_profile"}">${back ? "Profili i mëparshëm" : "Profili i radhës"}</small><b>${model ? escape(view.name(model)) : '<span data-i18n="all_profile_pages">Të gjitha profilet</span>'}</b></span>${back ? "" : view.arrow()}</a>`;
  const html = `<!doctype html>
<html lang="sq"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(name)} | LANI KOMPANI</title><meta name="description" content="${escape(profile.description[0])}"><link rel="canonical" href="https://www.lanikompani.com/${view.path(profile)}"><meta name="theme-color" content="#11191f"><link rel="icon" href="../images/logo.png"><link rel="stylesheet" href="../style.css?v=or2026a"><script src="../translations.js?v=or2026a" defer></script><script src="../profiles-data.js" defer></script><script src="../profile-view.js?v=or2026a" defer></script><script src="../profile-page.js?v=or2026a" defer></script></head>
<body class="product-page" data-profile-page="${profile.id}"><a class="skip-link" href="#main" data-i18n="skip">Kalo te përmbajtja</a>
<header class="header product-page-header">${brand}<a class="profile-home-link" href="${home}" data-i18n="all_profile_pages">Të gjitha profilet</a><div class="header-actions">${languages}<a class="header-cta" href="../index.html?profile=${encodeURIComponent(profile.id)}#oferte"><span data-i18n="start">Kërko ofertë</span>${view.arrow()}</a></div></header>
<main id="main" class="profile-page-main"><nav class="profile-breadcrumb" aria-label="Pozicioni në faqe" data-i18n-label="breadcrumb"><a href="${home}">${view.arrow(true)}<span data-i18n="back_profiles">Kthehu te profilet</span></a></nav><div id="profilePageContent">${view.render(profile, { assetPrefix: "../", quoteHref: `../index.html?profile=${profile.id}#oferte`, heading: "h1" })}</div><nav class="profile-page-order" aria-label="Profilet sipas radhës" data-i18n-label="profile_order">${pager(previous, true)}${pager(next, false)}</nav></main>
<footer class="profile-page-footer"><a href="../index.html">© LANI KOMPANI</a><a href="tel:+38971442821">+389 71 442 821</a><a href="../index.html#kontakti" data-i18n="nav_contact">Kontakti</a></footer><dialog id="galleryDialog" aria-label="Pamje e zmadhuar" data-i18n-label="viewer"><button class="dialog-close" aria-label="Mbyll fotografinë" data-i18n-label="close_image">×</button><img src="../images/${escape(profile.image || "logo.png")}" alt=""></dialog></body></html>\n`;
  if (index === 0) collectionHtml = html;
  const meta = socialMeta(
    name + " | LANI KOMPANI", profile.description[0], view.path(profile), profile.id,
    profile.imageAlt?.[0] || "Prerje e profilit " + name,
  );
  fs.writeFileSync(path.join(root, view.path(profile)), html.replace("</head>", meta + "</head>"));
});
const others = profiles.filter(
  (p) => !["schuco-living-md", "kommerling-88-md"].includes(p.id),
);
const collectionPath = "profilet/profilet-e-tjera.html";
const collectionDescription = "Profilet e tjera PVC Schüco dhe Kömmerling, me foto, karakteristika dhe parametra teknikë, të paraqitura me radhë.";
const collectionMeta = socialMeta(
  "Profilet e tjera PVC | LANI KOMPANI", collectionDescription,
  collectionPath, "lani-kompani", "Lani Kompani, profili i dritares PVC me tri fletë xhami",
);
collectionHtml = collectionHtml
  .replace(
    /<title>.*?<\/title>/,
    "<title>Profilet e tjera PVC | LANI KOMPANI</title>",
  )
  .replace(
    /<meta name="description" content="[^"]*">/,
    `<meta name="description" content="${escape(collectionDescription)}">`,
  )
  .replace(
    "https://www.lanikompani.com/" + view.path(profiles[0]),
    "https://www.lanikompani.com/" + collectionPath,
  )
  .replace(
    'class="product-page" data-profile-page="' + profiles[0].id + '"',
    'class="product-page profile-collection" data-profile-collection="other"',
  )
  .replace(
    'href="../index.html?profile=' + profiles[0].id + '#oferte"',
    'href="../index.html#oferte"',
  );
const start = collectionHtml.indexOf('<div id="profilePageContent">');
const end = collectionHtml.indexOf("</main>", start);
collectionHtml =
  collectionHtml.slice(0, start) +
  `<h1 class="profile-collection-title" data-i18n="other_profiles_page_title">Profilet e tjera PVC</h1><div id="profilePageContent">${others.map((p) => view.render(p, { assetPrefix: "../", quoteHref: `../index.html?profile=${p.id}#oferte`, heading: "h2" })).join("")}</div><a class="collection-back" href="${home}">${view.arrow(true)}<span data-i18n="back_profiles">Kthehu te profilet</span></a>` +
  collectionHtml.slice(end);
fs.writeFileSync(
  path.join(root, collectionPath),
  collectionHtml.replace("</head>", collectionMeta + "</head>"),
);
const locations = [
  "https://www.lanikompani.com/",
  "https://www.lanikompani.com/" + collectionPath,
  ...profiles.map((p) => "https://www.lanikompani.com/" + view.path(p)),
];
fs.writeFileSync(
  path.join(root, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${locations.map((url) => `  <url><loc>${url}</loc></url>`).join("\n")}\n</urlset>\n`,
);
console.log(
  `Generated ${profiles.length} standalone profile pages and sitemap.`,
);
