import { api, track } from "./data/api";
import React, { useState, useEffect, lazy, Suspense } from "react";
import { Header, Footer, links, path, Team } from "./site";
import { Information, AboutPage, ServicesPage, FAQ } from "./Information";
import { Home, Catalogue, Details, Contact, Payment } from "./Public";
import "@fontsource-variable/playfair-display";
import "@fontsource-variable/inter";
import "./design.css";
import "./motion.css";
const Owner = lazy(() => import("./admin/Owner"));
const raw = location.pathname.replace(/\.html$/, "").replace(/\/$/, "") || "/";
const route =
  {
    "/blog": "/properties",
    "/buy": "/properties",
    "/index": "/",
    "/team": "/agents",
    "/our-staff": "/agents",
    "/sell-your-property": "/sell",
    "/about-us": "/about",
    "/contact-us": "/contact",
    "/frequently-asked-questions": "/faqs",
  }[raw] || raw;
function Site() {
  const [data, setData] = useState(null),
    [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const result = await api("site");
        if (active) {
          setData((previous) =>
            previous?.version === result.version &&
            previous?.expires === result.expires
              ? previous
              : result,
          );
          setError(false);
        }
      } catch {
        if (active) setError(true);
      }
    }
    refresh();
    const id = setInterval(refresh, 15000);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      clearInterval(id);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  const loaded = Boolean(data);
  useEffect(() => {
    if (!loaded) return;
    if (["#featured-properties", "#updates"].includes(location.hash))
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
    if (!window.IntersectionObserver) return;
    const elements = document.querySelectorAll(
      "main .aboutStory > *,main .guideGrid, main .vision, main .services > *, main .feature, main .quoteCard, main .people > *, main .updates > *, main .visit .wrap",
    );
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) {
            entry.target.classList.add("arrived");
            observer.unobserve(entry.target);
          }
      },
      { rootMargin: "0px 0px -24px 0px" },
    );
    for (const el of elements) {
      el.classList.add("reveal");
      observer.observe(el);
    }
    return () => observer.disconnect();
  }, [loaded]);
  const oldName = new URLSearchParams(location.search).get("name");
  const detail = route.startsWith("/land/") || route === "/property-details";
  const legacyId = Number(route.match(/^\/land\/zse-(\d+)$/i)?.[1]);
  const plot = data?.plots.find(
    (p) =>
      route === path(p) ||
      p.id === legacyId ||
      (route === "/property-details" && p.name === oldName),
  );
  useEffect(() => {
    if (plot && location.pathname !== path(plot))
      history.replaceState(null, "", path(plot) + location.hash);
  }, [plot]);
  useEffect(() => {
    if (plot) track(plot.slug, "views");
  }, [plot?.slug]);
  const titles = {
    "/properties": "Plots of Land in Mbarara",
    "/payment": "Payment options",
    "/sell": "Sell your property with us",
    "/agents": "Our Staff",
    "/faqs": "Frequently Asked Questions",
  };
  const title = detail
    ? plot?.name || "Plot details"
    : titles[route] ||
      links.find((l) => l[1] === route)?.[0] ||
      "Page not found";
  useEffect(() => {
    document.title =
      route === "/"
        ? "Zalseef Estates | Land for sale in Mbarara"
        : title + " | Zalseef Estates";
  }, [title]);
  if (!data)
    return (
      <div className="wrap space loading" role="status">
        {error ? (
          <a href={location.href}>Unable to load listings. Try again.</a>
        ) : (
          "Loading Zalseef Estates…"
        )}
      </div>
    );
  const { company } = data,
    plots = data.plots.filter((p) => p.status === "Available");
  const pages = {
    "/": <Home company={company} plots={plots} />,
    "/about": (
      <Information plots={plots}>
        <AboutPage company={company} />
      </Information>
    ),
    "/services": (
      <Information plots={plots}>
        <ServicesPage />
      </Information>
    ),
    "/agents": <Team list={company.team} full />,
    "/faqs": (
      <Information plots={plots}>
        <FAQ />
      </Information>
    ),
    "/properties": <Catalogue plots={plots} />,
    "/sell": (
      <Information plots={plots}>
        <Contact sell />
      </Information>
    ),
    "/contact": <Contact updates={company.updates} />,
    "/payment": <Payment />,
  };
  return (
    <>
      <Header
        title={title}
        route={detail ? "/properties" : route}
        company={company}
      />
      <main>
        {error && (
          <div role="alert" className="wrap">
            Offline. Availability may have changed.
          </div>
        )}
        {detail ? (
          <Details plot={plot} plots={plots} />
        ) : (
          pages[route] || (
            <section className="wrap space">
              <a href="/">Return to home</a>
            </section>
          )
        )}
      </main>
      <Footer />
    </>
  );
}
export default function App() {
  return route === "/manage" ? (
    <Suspense fallback={null}>
      <Owner />
    </Suspense>
  ) : (
    <Site />
  );
}
