(() => {
  const $ = (s) => document.querySelector(s);
  const view = window.LaniProfileView;
  const featuredIds = ["schuco-living-md", "kommerling-88-md"];
  const featured = featuredIds.map((id) =>
    profileCatalog.find((p) => p.id === id),
  );
  function renderCatalog() {
    const root = $("#profileCards");
    const open = new Set([...root.querySelectorAll(".profile-technical[open]")]
      .map(node => node.closest("article").id));
    const en = document.documentElement.lang === "en";
    root.innerHTML = featured.map(p => view.render(p, {
      en, technicalOpen: open.has("profile-" + p.id),
    })).join("");

    // Keep the same reference images, highlights and data as the detail pages.
    for (const p of featured) {
      const card = $("#profile-" + p.id);
      const picture = card.querySelector(".profile-cutaway-button");
      const specs = card.querySelector(".profile-technical");
      const title = card.querySelector("h3");
      const quote = card.querySelector(".profile-quote");
      specs.querySelector("summary").after(card.querySelector(".profile-feature-list"));
      specs.querySelector("summary span").textContent = en ? "Specifications" : "Të dhënat teknike";
      quote.setAttribute("aria-label", quote.textContent.trim() + " · " + view.name(p));
      picture.querySelector(".cutaway-zoom").remove();
      picture.insertAdjacentHTML("afterbegin",
        '<span class="depth" aria-hidden="true">' + p.depth + '<small>mm</small></span>');
      picture.insertAdjacentHTML("beforeend", '<span class="zoom-mark" aria-hidden="true"></span>');
      card.replaceChildren(title, picture, specs, quote);
      card.setAttribute("data-enter", "");
    }
    document.dispatchEvent(new Event("catalogrender"));
  }
  document.addEventListener("click", (event) => {
    const quote = event.target.closest("[data-profile-quote]");
    if (quote) {
      const p = profileCatalog.find((p) => p.id === quote.dataset.profileQuote);
      if (p) $("#userService").value = view.name(p);
    }
  });
  const group = document.createElement("optgroup");
  group.label = "PVC · Schüco / Kömmerling";
  profileCatalog.forEach((p) => {
    const option = document.createElement("option");
    option.value = option.textContent = view.name(p);
    group.append(option);
  });
  $("#userService")
    .querySelectorAll("option")
    .forEach((option) => {
      if (/Schüco|Kömmerling/.test(option.value)) option.remove();
    });
  $("#userService").insertBefore(group, $("#userService").children[1]);
  const quoteId = new URLSearchParams(location.search).get("profile");
  const requested = profileCatalog.find((p) => p.id === quoteId);
  if (requested) $("#userService").value = view.name(requested);
  document.addEventListener("languagechange", renderCatalog);
  renderCatalog();
  window.revealProfile = (id) => {
    const profile = profileCatalog.find((p) => p.id === id);
    if (!profile) return;
    if (!featuredIds.includes(id)) {
      location.assign("profilet/profilet-e-tjera.html#profile-" + id);
      return;
    }
    document
      .getElementById("profile-" + id)
      ?.scrollIntoView({ behavior: "instant" });
  };
})();
