(() => {
  const view = window.LaniProfileView;
  const profile = profileCatalog.find(
    (p) => p.id === document.body.dataset.profilePage,
  );
  const collection = document.body.dataset.profileCollection === "other";
  const visibleProfiles = collection
    ? profileCatalog.filter(
        (p) => !["schuco-living-md", "kommerling-88-md"].includes(p.id),
      )
    : profile
      ? [profile]
      : [];
  if (!visibleProfiles.length) return;
  const breakpoint = matchMedia("(min-width:801px)");
  function render(event) {
    const lang = document.documentElement.lang;
    const expanded = new Map(Array.from(
      document.querySelectorAll("#profilePageContent article"),
      el => [el.id, el.querySelector(".profile-technical")?.open],
    ));
    document.getElementById("profilePageContent").innerHTML = visibleProfiles
      .map((p) =>
        view.render(p, {
          lang,
          assetPrefix: "../",
          technicalOpen: event ? (expanded.get("profile-" + p.id) ?? breakpoint.matches) : breakpoint.matches,
          quoteHref: `../index.html?profile=${encodeURIComponent(p.id)}#oferte`,
          heading: collection ? "h2" : "h1",
        }),
      )
      .join("");
    document.title = `${collection ? LaniLocale.text("other_profiles_page_title") : view.name(profile)} | LANI KOMPANI`;
    const meta = document.querySelector('meta[name="description"]');
    if (collection) meta.content = view.collectionDescription(lang);
    else meta.content = view.describe(profile, lang);
  }
  document.addEventListener("languagechange", render);
  breakpoint.addEventListener("change", (event) =>
    document.querySelectorAll(".profile-technical").forEach((detail) => {
      detail.open = event.matches;
    }),
  );
  render();
  const gallery = document.getElementById("galleryDialog");
  let trigger;
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-gallery]");
    if (!button) return;
    trigger = button;
    gallery.querySelector("img").src = button.dataset.gallery;
    gallery.querySelector("img").alt = button.querySelector("img").alt;
    gallery.showModal();
  });
  document
    .querySelector(".dialog-close")
    .addEventListener("click", () => gallery.close());
  gallery.addEventListener("click", (event) => {
    if (event.target === gallery) gallery.close();
  });
  gallery.addEventListener("close", () => trigger?.focus());
})();
