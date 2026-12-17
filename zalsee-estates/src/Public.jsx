import { track, api, enabled } from "./data/api";
import React, { useState } from "react";
import {
  MapPinned,
  Building2,
  UserRound,
  TextAlignStart,
  MessageSquareText,
  Send,
  Wallet,
  Grid2x2,
  Layers,
  HandCoins,
  Phone,
  Mail,
  MapPin,
  Share2,
  SlidersHorizontal,
  Expand,
  X,
} from "lucide-react";
import {
  Label,
  CTA,
  Facts,
  Card,
  Arrows,
  About,
  Guidance,
  Services,
  Testimonials,
  Team,
  wa,
  money,
  size,
  path,
  tel,
  phone,
  email,
  address,
  map,
} from "./site";
import { Carousel } from "./Carousel";
const urlParams = new URLSearchParams(location.search);
function Featured({ plots }) {
  const ordered = [...plots].sort(
    (a, b) => Number(b.featured) - Number(a.featured),
  );
  const first = ordered[0];
  if (!first)
    return (
      <section className="wrap space">
        <h2>Looking for land?</h2>
        <CTA href="/contact">Contact us for availability</CTA>
      </section>
    );
  return (
    <section
      className="featured"
      id="featured-properties"
      aria-labelledby="featured-title"
    >
      <div className="wrap space">
        <div className="featuredHeading">
          <Label>Featured properties in Mbarara City</Label>
          <h2 id="featured-title">Land for sale in Mbarara</h2>
          <p className="sectionIntro">
            Browse available plots around Mbarara and ask our team about payment
            options or a guided visit.
          </p>
        </div>
        <div className="two feature">
          <a className="featurePhoto" href={path(first)}>
            <img loading="lazy" src={first.photos[0]} alt={first.name} />
          </a>
          <div className="featureInfo">
            <h2>{first.name}</h2>
            <p>{first.description}</p>
            {first.idealFor && (
              <p className="featureUse">
                <b>Ideal for:</b> {first.idealFor}
              </p>
            )}
            <Facts p={first} />
            <CTA href={path(first)}>Read more</CTA>
          </div>
        </div>
        {ordered.length > 1 && (
          <Carousel label="property" multiple>
            {ordered.map((item) => (
              <Card key={item.id} p={item} />
            ))}
          </Carousel>
        )}
      </div>
    </section>
  );
}
function UpdateCard({ update: { image, name, text } }) {
  const viewer = React.useRef(null);
  return (
    <article>
      <button
        className="posterPreview"
        aria-haspopup="dialog"
        aria-label={`View full poster for ${name}`}
        onClick={() => viewer.current.showModal()}
      >
        <img loading="lazy" src={image} alt="" />
        <span>
          <Expand size={16} /> View poster
        </span>
      </button>
      <dialog
        ref={viewer}
        className="posterViewer"
        aria-label={name}
        onClick={(event) => {
          if (event.target === event.currentTarget) viewer.current.close();
        }}
      >
        <button
          onClick={() => viewer.current.close()}
          aria-label="Close poster"
        >
          <X />
        </button>
        <img loading="lazy" src={image} alt={name} />
      </dialog>
      <div className="updateCopy">
        <h3>{name}</h3>
        <p>{text}</p>
        <CTA href={`/contact?update=${encodeURIComponent(name)}`}>Enquire</CTA>
      </div>
    </article>
  );
}

export function Home({ company, plots }) {
  return (
    <>
      <div className="wrap">
        <div className="promos">
          <a href="/properties">
            <MapPinned />
            <h3>Affordable plots in Mbarara</h3>
            <p>
              Browse available land by location and budget. Compare prices and
              plot sizes before you visit.
            </p>
          </a>
          <div>
            <h3>Flexible payment plans</h3>
            <p>
              Ask about a deposit and instalments for the plot you have in mind.
            </p>
            <CTA href="/contact?request=payment">Contact us</CTA>
          </div>
        </div>
      </div>
      <About company={company} />
      <Guidance />
      <Featured plots={plots} />
      <Services />
      <Testimonials list={company.testimonials} />
      {company.updates.length > 0 && (
        <section
          id="updates"
          className="wrap space"
          aria-labelledby="updatesTitle"
        >
          <Label>From Zalseef Estates</Label>
          <h2 id="updatesTitle">News &amp; updates</h2>
          <div className="three updates">
            {company.updates.map((u, i) => (
              <UpdateCard key={i} update={u} />
            ))}
          </div>
        </section>
      )}
      <Team list={company.team} />
    </>
  );
}
export function Catalogue({ plots }) {
  const [search, setSearch] = useState(urlParams.get("q") || ""),
    [area, setArea] = useState(urlParams.get("area") || ""),
    [budget, setBudget] = useState(urlParams.get("budget") || ""),
    [sort, setSort] = useState(urlParams.get("sort") || ""),
    [num, setNum] = useState(Number(urlParams.get("page")) || 1);
  const [expanded, setExpanded] = useState(
    Boolean(search || area || budget || sort),
  );
  const filtered = plots.filter(
    (p) =>
      (!area || p.location === area) &&
      (!budget || p.price <= Number(budget)) &&
      (p.name + " " + p.location)
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  if (sort)
    filtered.sort((a, b) =>
      sort === "low" ? a.price - b.price : b.price - a.price,
    );
  const pages = Math.max(1, Math.ceil(filtered.length / 9)),
    current = Math.min(Math.max(1, Math.floor(num)), pages);
  function change(fn) {
    return (e) => {
      fn(e.target.value);
      setNum(1);
    };
  }
  React.useEffect(() => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries({
      q: search,
      area,
      budget,
      sort,
      page: current > 1 ? current : "",
    }))
      if (v) params.set(k, v);
    history.replaceState(
      null,
      "",
      "/properties" + (params.size ? "?" + params : ""),
    );
  }, [search, area, budget, sort, current]);
  return (
    <section className="wrap space catalogue">
      <h2>Properties List</h2>
      <div className="searchBar">
        <span aria-live="polite">
          {filtered.length} available {filtered.length === 1 ? "plot" : "plots"}
        </span>
        <button
          className="link"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          aria-controls="plotFilters"
        >
          <SlidersHorizontal size={16} />{" "}
          {expanded ? "Hide filters" : "Search & filter"}
        </button>
        {(search || area || budget || sort) && (
          <a className="link" href="/properties">
            Reset filters
          </a>
        )}
      </div>
      <div
        className={"filterPanel" + (expanded ? " expanded" : "")}
        id="plotFilters"
        inert={!expanded}
      >
        <div>
          <div className="filters">
            <label>
              Keyword
              <input
                type="search"
                value={search}
                placeholder="Plot name or location"
                onChange={change(setSearch)}
              />
            </label>
            <label>
              Location
              <select value={area} onChange={change(setArea)}>
                <option value="">All locations</option>
                {[...new Set(plots.map((p) => p.location))].sort().map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </label>
            <label>
              Maximum price
              <select value={budget} onChange={change(setBudget)}>
                <option value="">All budgets</option>
                {[3, 5, 8, 10, 12, 20].map((n) => (
                  <option value={n * 1000000} key={n}>
                    UGX {n} million
                  </option>
                ))}
              </select>
            </label>
            <label>
              Sort by
              <select value={sort} onChange={change(setSort)}>
                <option value="">Default order</option>
                <option value="low">Lowest price</option>
                <option value="high">Highest price</option>
              </select>
            </label>
          </div>
        </div>
      </div>
      <div className="three">
        {filtered.slice((current - 1) * 9, current * 9).map((p) => (
          <Card key={p.id} p={p} />
        ))}
      </div>
      {!filtered.length && <p>Try another location or increase your budget.</p>}
      {pages > 1 && (
        <div className="row">
          <span>
            Page {current} of {pages}
          </span>
          <Arrows
            label="page"
            onStep={(d) => {
              setNum(((current - 1 + d + pages) % pages) + 1);
              document
                .querySelector(".catalogue")
                ?.scrollIntoView({ block: "start" });
            }}
          />
        </div>
      )}
    </section>
  );
}
export function Details({ plot: p, plots }) {
  const [photo, setPhoto] = useState(null),
    [copy, setCopy] = useState("");
  if (!p)
    return (
      <section className="wrap space">
        <h2>This listing is unavailable.</h2>
        <CTA href="/properties">Browse available plots</CTA>
      </section>
    );
  const url = location.origin + path(p);
  const selected = p.photos.includes(photo) ? photo : p.photos[0];
  const showCount = p.status === "Available" && p.plotsLeft != null;
  async function share() {
    try {
      await navigator.clipboard.writeText(url);
      setCopy("Link copied");
    } catch {
      setCopy(url);
    }
  }
  return (
    <section className="wrap plotDetails">
      <div className="two feature propertyOverview">
        <div className="detailGallery">
          <a
            href={selected}
            target="_blank"
            rel="noreferrer"
            className="detailCover"
            aria-label={"View full photo of " + p.name}
          >
            <img
              key={selected}
              className="detailPhoto"
              src={selected}
              alt={p.name}
            />
          </a>
          {p.photos.length > 1 && (
            <div className="thumbs" role="group" aria-label="Property photos">
              {p.photos.map((image, i) => (
                <button
                  key={image}
                  type="button"
                  aria-pressed={image === selected}
                  onClick={() => setPhoto(image)}
                >
                  <img src={image} alt={"Photo " + (i + 1)} />
                </button>
              ))}
            </div>
          )}
          <div className="plotTools">
            <a href={tel}>
              <Phone size={15} /> Call us
            </a>
            <button type="button" onClick={share} aria-live="polite">
              <Share2 size={15} /> {copy || "Copy plot link"}
            </button>
          </div>
        </div>
        <div className="detailSummary">
          <h2>Property Details</h2>
          {p.description && <p>{p.description}</p>}
          {p.idealFor && (
            <p>
              <b className="detailKey">Ideal for</b> {p.idealFor}
            </p>
          )}
          {p.features && (
            <p>
              <b className="detailKey">Features</b> {p.features}
            </p>
          )}
          <dl className="detailFacts">
            {[
              [MapPin, "Location", p.location],
              [HandCoins, "Price per plot", money(p.price)],
              [Grid2x2, "Size", size(p)],
              [
                Layers,
                showCount ? "Plots left" : "Availability",
                showCount ? String(p.plotsLeft).padStart(2, "0") : p.status,
              ],
            ].map(([Icon, key, value]) => (
              <div key={key}>
                <dt className="detailKey">
                  <Icon size={40} strokeWidth={1.15} aria-hidden="true" />
                  {key}
                </dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {p.status === "Available" ? (
            <a
              className="cta"
              onClick={() => track(p.slug, "clicks")}
              href={wa(
                "Hello Zalseef Estates, I would like to ask about " +
                  p.name +
                  " in " +
                  p.location +
                  " at " +
                  money(p.price) +
                  ". Can you confirm the dimensions, available documents and when I can visit? " +
                  url,
              )}
              target="_blank"
              rel="noreferrer"
            >
              Ask about this property
            </a>
          ) : (
            <CTA href="/properties">View available land</CTA>
          )}
        </div>
      </div>
      {plots.some((i) => i.id !== p.id) && (
        <>
          <div className="featuredHeading">
            <Label>You might also like</Label>
            <h2>Other Properties</h2>
          </div>
          <div className="three">
            {plots
              .filter((i) => i.id !== p.id)
              .slice(0, 3)
              .map((i) => (
                <Card p={i} key={i.id} />
              ))}
          </div>
        </>
      )}
    </section>
  );
}
export function Payment() {
  return (
    <div className="wrap space two paymentPage">
      <div>
        <Label>Payment options</Label>
        <h2>Before you pay</h2>
        <p>
          Confirm the account details, plot name and agreed terms directly with
          the office before making a payment.
        </p>
        <CTA href={tel}>Call the office</CTA>
      </div>
      <div>
        <h3>Account name · Muhumuza Muhammad</h3>
        {[
          ["Centenary Bank", "3203586814"],
          ["Equity Bank", "1013103238750"],
          ["GTCO Bank", "214/184169/115803/0"],
          ["Airtel Money", "0708124902"],
          ["MTN MoMo", "0760335702"],
        ].map(([a, b]) => (
          <div className="row pay" key={a}>
            {a}
            <b>{b}</b>
          </div>
        ))}
      </div>
    </div>
  );
}
function ContactField({ icon: Icon, label, multiline, ...props }) {
  const Control = multiline ? "textarea" : "input";
  return (
    <label>
      {label}{" "}
      <span className="requiredMark" aria-hidden="true">
        *
      </span>
      <span className="contactInput">
        <Icon size={19} strokeWidth={1.7} aria-hidden="true" />
        <Control {...props} required />
      </span>
    </label>
  );
}

export function Contact({ sell, updates = [] }) {
  const subject = sell
    ? "Sell my land"
    : {
        visit: "Book a site visit",
        payment: "Payment plans",
        "list-land": "Sell my land",
        "submit-property": "Sell my land",
      }[urlParams.get("request")] ||
      updates.find((u) => u.name === urlParams.get("update"))?.name ||
      "";
  const [feedback, feedbackSet] = React.useState("");
  const note = enabled
    ? "Submitting saves your enquiry with Zalseef and opens WhatsApp for review."
    : "Review and send your message in WhatsApp.";
  function send(e) {
    e.preventDefault();
    const data = new FormData(e.target);
    if (enabled)
      api("enquiry", JSON.stringify(Object.fromEntries(data)))
        .then(() =>
          feedbackSet("Enquiry saved. You can also send it in WhatsApp."),
        )
        .catch(() =>
          feedbackSet(
            "Could not save your enquiry. Please send it in WhatsApp.",
          ),
        );
    window.open(
      wa(
        [
          "Hello Zalseef Estates",
          ...[...data].map(([k, v]) => k + " — " + v),
        ].join("\n"),
      ),
      "_blank",
      "noopener,noreferrer",
    );
  }
  if (!sell)
    return (
      <section className="wrap contactPage" aria-labelledby="contactTitle">
        <div className="contactDetails">
          <Label>Let’s Talk</Label>
          <h2 id="contactTitle">Get in Touch</h2>
          <p>
            Ask us about available plots, payment options or a guided site
            visit. You can also visit our office in Mbarara to speak with a
            member of our team.
          </p>
          <p>
            Phone Contacts: <a href={tel}>{phone}</a>
          </p>
          <p>
            Email: <a href={"mailto:" + email}>{email}</a>
          </p>
          <div className="contactOffice">
            <Building2 size={70} strokeWidth={1.1} aria-hidden="true" />
            <div>
              <h3>Office Location</h3>
              <a href={map} target="_blank" rel="noreferrer">
                {address}
              </a>
            </div>
          </div>
          <iframe
            loading="lazy"
            className="map"
            title="Zalseef Estates office"
            src={map + "&output=embed"}
          />
        </div>
        <form
          className="contactForm"
          onSubmit={send}
          aria-labelledby="messageTitle"
        >
          <h3 id="messageTitle">Send a message</h3>
          <div className="contactPair">
            <ContactField
              icon={UserRound}
              label="Names"
              name="Name"
              placeholder="Your names"
              autoComplete="name"
              maxLength={80}
            />
            <ContactField
              icon={Mail}
              label="Your Email"
              type="email"
              name="Email"
              placeholder="you@example.com"
              autoComplete="email"
              maxLength={254}
            />
          </div>
          <ContactField
            icon={TextAlignStart}
            label="Subject"
            name="Subject"
            placeholder="Subject"
            defaultValue={subject}
            maxLength={120}
          />
          <ContactField
            icon={MessageSquareText}
            label="Message"
            name="Message"
            placeholder="Message"
            multiline
            rows={8}
            maxLength={900}
          />
          <div className="contactSubmit">
            <small id="whatsappNote" role="status">
              {feedback || note}
            </small>
            <button
              type="submit"
              className="cta"
              aria-describedby="whatsappNote"
            >
              <Send size={18} aria-hidden="true" /> Submit a message
            </button>
          </div>
        </form>
      </section>
    );
  return (
    <>
      <p>
        Tell us where your property is, how large it is and the price you have
        in mind. Our <a href="/agents">Mbarara team</a> will follow up with you
        on WhatsApp. You can also <a href={tel}>call the office</a> or{" "}
        <a href={"mailto:" + email}>email us</a>.
      </p>
      <form
        className="contactForm sellerForm"
        onSubmit={send}
        aria-labelledby="sellTitle"
      >
        <h3 id="sellTitle">Tell us about your land</h3>
        <div className="contactPair">
          <ContactField
            icon={UserRound}
            label="Your name"
            name="Name"
            placeholder="Your name"
            autoComplete="name"
            maxLength={80}
          />
          <ContactField
            icon={TextAlignStart}
            label="Subject"
            name="Subject"
            defaultValue={subject}
            maxLength={120}
          />
        </div>
        <div className="contactPair">
          <ContactField
            icon={MapPin}
            label="Location"
            name="Location"
            placeholder="Village or neighbourhood"
            maxLength={150}
          />
          <ContactField
            icon={Wallet}
            label="Asking price in UGX"
            name="Price"
            type="number"
            min="1"
            placeholder="Asking price"
          />
        </div>
        <ContactField
          icon={MessageSquareText}
          label="Phone number"
          name="Phone"
          type="tel"
          maxLength={30}
          placeholder="Your WhatsApp number"
        />
        <ContactField
          icon={MessageSquareText}
          label="Size and description"
          name="Message"
          placeholder="Include the plot dimensions and nearby landmarks"
          multiline
          rows={4}
          maxLength={900}
        />
        <div className="contactSubmit">
          <small role="status">{feedback || note}</small>
          <button className="cta" type="submit">
            <Send size={18} aria-hidden="true" />
            Continue to WhatsApp
          </button>
        </div>
      </form>
    </>
  );
}
