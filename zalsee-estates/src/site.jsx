import { Carousel } from "./Carousel";
import React, { useEffect, useState, useRef } from "react";
import {
  MapPin,
  Phone,
  Menu,
  X,
  ArrowRight,
  Wallet,
  ChevronLeft,
  ChevronRight,
  KeyRound,
  FileText,
  Navigation,
  Maximize,
  Check,
} from "lucide-react";
import {
  FaWhatsapp,
  FaFacebook,
  FaTwitter,
  FaLocationDot,
  FaPhone,
  FaInstagram,
  FaYoutube,
  FaTiktok,
} from "react-icons/fa6";

export const money = (n) => "UGX " + Number(n).toLocaleString("en-UG");
export const address = "St. Paul Shopping Mall, Room C-10, Mbarara, Uganda";
export const phone = "+256 708 124902";
export const email = "zalseefmhd256@gmail.com";
export const tel = "tel:+256708124902";
export const wa = (text) =>
  "https://wa.me/256708124902?text=" + encodeURIComponent(text);
export const map =
  "https://maps.google.com/maps?hl=en&q=St%20Paul%20Shopping%20Mall&ll=-0.6081090765287931,30.66326096083762&z=18";
export const path = (p) => "/land/" + p.slug;
export const size = (p) => p.size.replace(/(\d)\s*x\s*(\d)/i, "$1 × $2");
const land = "/images/plots/";
export const links = [
  ["Home", "/"],
  ["Buy", "/properties"],
  ["Services", "/services"],
  ["Sell", "/sell"],
  ["About Us", "/about"],
  ["Team", "/agents"],
  ["FAQs", "/faqs"],
  ["Contact Us", "/contact"],
];
function Social() {
  return (
    <div className="social">
      {[
        [FaTwitter, "Twitter", "twitter.com/zalseefestates"],
        [FaFacebook, "Facebook", "www.facebook.com/zalseefestates"],
        [FaInstagram, "Instagram", "www.instagram.com/zalseef_estates_uganda"],
        [FaTiktok, "TikTok", "www.tiktok.com/@zalseef_estates"],
        [FaYoutube, "YouTube", "www.youtube.com/@ZalseefEstates"],
      ].map(([Icon, label, url]) => (
        <a
          href={"https://" + url}
          key={label}
          aria-label={label}
          target="_blank"
          rel="noreferrer"
        >
          <Icon />
        </a>
      ))}
    </div>
  );
}
export function Brand() {
  return (
    <a className="brand" href="/">
      <img src="/images/brand/logo.png" alt="" />
      <span>
        ZALSEEF<small>ESTATES</small>
      </span>
    </a>
  );
}
function HeroPhotos({ photos }) {
  const [active, show] = useState(photos[0]);
  const [loaded, markLoaded] = useState([]);
  const container = useRef(null);
  useEffect(() => {
    const ready = photos.filter((src) => loaded.includes(src));
    if (ready.length) show((current) => current ?? ready[0]);
    if (ready.length < 2) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const timer = setInterval(() => {
      if (
        document.hidden ||
        motion.matches ||
        container.current.getBoundingClientRect().bottom <= 0
      )
        return;
      show((current) => ready[(ready.indexOf(current) + 1) % ready.length]);
    }, 5000);
    return () => clearInterval(timer);
  }, [photos, loaded]);

  return (
    <div className="heroPhotos" ref={container} aria-hidden="true">
      {photos.map((src, i) => (
        <img
          key={src}
          src={src}
          alt=""
          fetchPriority={i === 0 ? "high" : "low"}
          className={src === active ? "current" : ""}
          onLoad={() => markLoaded((list) => [...list, src])}
          onError={() =>
            show((current) => (current === src ? (loaded[0] ?? null) : current))
          }
        />
      ))}
    </div>
  );
}
function PublicLinks({ route, onNavigate }) {
  return (
    <nav aria-label="Main navigation">
      {links.map(([name, url]) => (
        <a
          key={url}
          href={url}
          aria-current={route === url ? "page" : undefined}
          onClick={onNavigate}
        >
          {name}
          {onNavigate && <ChevronRight size={17} aria-hidden="true" />}
        </a>
      ))}
    </nav>
  );
}

function PublicNavigation({ route }) {
  const slot = useRef(null);
  const drawer = useRef(null);
  const [pinned, setPinned] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const menu = drawer.current;
    const desktop = window.matchMedia("(min-width: 901px)");
    function update() {
      setPinned(slot.current.getBoundingClientRect().top < 0);
    }
    function closeOnDesktop() {
      if (desktop.matches && menu.open) menu.close();
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      desktop.removeEventListener("change", closeOnDesktop);
    };
  }, []);
  function close() {
    drawer.current.close();
  }
  return (
    <div className="navSlot" ref={slot}>
      <div className={pinned ? "publicBar pinned" : "publicBar"}>
        <div className="wrap navigation">
          <Brand />
          <button
            type="button"
            aria-label="Open menu"
            aria-expanded={open}
            aria-haspopup="dialog"
            aria-controls="public-drawer"
            className="toggle"
            onClick={() => {
              drawer.current.showModal();
              setOpen(true);
            }}
          >
            <Menu />
          </button>
          <PublicLinks route={route} />
        </div>
      </div>
      <dialog
        id="public-drawer"
        className="publicDrawer"
        ref={drawer}
        aria-label="Site menu"
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (
            event.target === event.currentTarget &&
            event.clientX < event.currentTarget.getBoundingClientRect().left
          )
            close();
        }}
      >
        <div className="drawerTop">
          <Brand />
          <button
            type="button"
            className="toggle"
            aria-label="Close menu"
            onClick={close}
          >
            <X />
          </button>
        </div>
        <PublicLinks route={route} onNavigate={close} />
      </dialog>
    </div>
  );
}

export function Header({ route, company, title }) {
  const home = route === "/";
  const photos = React.useMemo(
    () => [...new Set([company.hero, ...(company.heroSlides ?? [])])],
    [company.hero, company.heroSlides],
  );
  return (
    <>
      <header
        className={"mast " + (home ? "home" : "")}
        style={home ? undefined : { "--hero": 'url("' + company.hero + '")' }}
      >
        {home && <HeroPhotos key={photos.join("|")} photos={photos} />}
        <div className="top">
          <div className="wrap">
            <a href={map} target="_blank" rel="noreferrer">
              <FaLocationDot />
              {address}
            </a>
            <a href={tel}>
              <FaPhone />
              {phone}
            </a>
            <Social />
          </div>
        </div>
        <PublicNavigation route={route} />
        {home ? (
          <div className="wrap hero">
            <div className="heroCopy">
              <h1>{company.headline}</h1>
              <p>{company.intro}</p>
            </div>
            <svg
              className="portrait"
              role="img"
              aria-label="Nuwajuna Mackilna, Zalseef Estates"
              viewBox="0 22 1160 928"
              preserveAspectRatio="xMidYMax meet"
            >
              <defs>
                <clipPath id="portrait">
                  <path
                    clipRule="evenodd"
                    d="M329 950 Q333 884 355 856 Q355 777 372 728 Q363 709 366 677 L345 650 Q321 664 298 658 Q241 640 213 609 Q181 578 154 530 L112 484 L110 472 Q83 475 47 458 L2 435 Q2 426 15 423 Q26 413 39 424 L60 439 L45 414 Q44 405 65 409 L99 414 Q142 416 161 421 Q170 421 175 429 L222 457 Q259 486 294 504 L301 481 L319 453 L315 423 L307 393 Q320 350 366 331 L385 316 L432 290 Q449 275 471 266 C465 257 451 263 443 252 Q430 247 438 226 L438 207 L445 198 L457 194 Q453 185 465 175 L473 168 L481 170 L469 131 L471 107 L469 96 L482 77 L496 59 L515 43 L533 36 L558 32 L577 30 L586 36 Q615 42 626 59 L637 76 Q646 85 645 104 L649 115 L647 132 Q665 195 650 230 L739 274 Q810 288 847 351 L866 410 Q884 420 881 454 L899 449 Q904 423 943 403 L984 357 Q991 346 1011 341 Q1036 334 1073 340 L1108 336 Q1121 338 1099 358 L1132 343 L1145 345 Q1157 345 1159 354 L1133 374 Q1099 389 1050 389 Q1059 405 1037 426 L1009 485 Q980 541 921 594 Q879 625 818 581 L837 648 L851 669 L832 721 Q857 783 866 903 Q879 921 882 950 Z M445 241 Q457 248 462 239 Q453 259 445 241Z M442 221 L448 231 L444 229Z M462 184 L470 171 L465 185Z"
                  />
                </clipPath>
              </defs>
              <image
                href="/images/people/secretary-hero.jpg"
                width="1160"
                height="950"
                clipPath="url(#portrait)"
              />
            </svg>
          </div>
        ) : (
          <div className="wrap inner">
            <h1>{title}</h1>
            <div>
              <a href="/">Home</a> <span aria-hidden="true">»</span> {title}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
export function Footer() {
  return (
    <>
      <footer>
        <div className="wrap footerGrid">
          <div>
            <Brand />
            <p>Land dealers in Mbarara, Uganda.</p>
            <Social />
          </div>
          <div>
            <h3>Quick Links</h3>
            {links.slice(1, 5).map(([n, h]) => (
              <a key={h} href={h}>
                {n}
              </a>
            ))}
          </div>
          <div>
            <h3>Useful Links</h3>
            <a href="/agents">Our team</a>
            <a href="/faqs">FAQs</a>
            <a href="/payment">Payment options</a>
            <a href="/contact?request=visit">Book a site visit</a>
          </div>
          <div>
            <h3>Office Contacts</h3>
            <a href={map}>{address}</a>
            <a href={tel}>{phone}</a>
            <a href={"mailto:" + email}>{email}</a>
          </div>
        </div>
        <div className="wrap copyright">
          © {new Date().getFullYear()} Zalseef Estates · All rights reserved
        </div>
      </footer>
      <a
        className="floating"
        href={wa(
          "Hello Zalseef Estates, I would like to enquire about land in Mbarara.",
        )}
        target="_blank"
        rel="noreferrer"
        aria-label="Chat on WhatsApp"
      >
        <FaWhatsapp />
      </a>
    </>
  );
}
export function Label({ children }) {
  return <div className="label">{children}</div>;
}
export function CTA({ href, children }) {
  return (
    <a className="cta" href={href}>
      {children}
      <ArrowRight size={18} />
    </a>
  );
}
export function Facts({ p }) {
  return (
    <ul className="facts">
      <li>
        <MapPin />
        {p.location}
      </li>
      <li>
        <Wallet />
        {money(p.price)} per plot
      </li>
      <li>
        <Maximize />
        {size(p)}
      </li>
    </ul>
  );
}
export function Card({ p }) {
  return (
    <a
      className="plot"
      aria-label={p.name + ", " + money(p.price) + ", " + p.location}
      href={path(p)}
    >
      <div>
        <img loading="lazy" src={p.photos[0]} alt={p.location} />
      </div>
      <article>
        <h3>{p.name}</h3>
        {(p.idealFor || p.description) && (
          <p className="plotUse">
            <b>{p.idealFor ? "Ideal for:" : "About:"}</b>{" "}
            {p.idealFor || p.description}
          </p>
        )}
        <p>
          <b>Location:</b> {p.location}
        </p>
        <div className="plotFacts">
          <span>
            <Maximize size={17} />
            {size(p)}
          </span>
          <span>
            <Wallet size={18} />
            {money(p.price)}
          </span>
        </div>
        <strong>
          Read more <ArrowRight size={17} />
        </strong>
      </article>
    </a>
  );
}
export function Arrows({ onStep, label }) {
  return (
    <div className="arrows">
      <button aria-label={"Previous " + label} onClick={() => onStep(-1)}>
        <ChevronLeft />
      </button>
      <button aria-label={"Next " + label} onClick={() => onStep(1)}>
        <ChevronRight />
      </button>
    </div>
  );
}
export function About({ company }) {
  return (
    <section className="wrap two aboutStory">
      <div>
        <Label>About Us</Label>
        <h2>Your land partner in Mbarara</h2>
        <p>{company.about}</p>
        <CTA href="/about">Read more</CTA>
      </div>
      <div
        className="storyPicture"
        role="img"
        aria-label="Road through a residential area"
        style={{ "--story": 'url("' + land + 'land9.jpg")' }}
      >
        <span />
        <span />
      </div>
    </section>
  );
}
export function Guidance() {
  return (
    <>
      <section className="guidance">
        <div className="wrap space">
          <div className="row vision">
            <div>
              <Label>Commitment</Label>
              <h2>Our Vision</h2>
              <p>
                To make land ownership accessible to more people in Mbarara
                through clear information, affordable options and personal
                guidance.
              </p>
            </div>
            <CTA href="/contact">Talk to us</CTA>
          </div>
          <div className="two guideGrid">
            <Carousel label="land" interval={4200}>
              {[
                ["land3.jpg", "Agricultural land from above"],
                ["land5.jpg", "Open land and trees"],
                ["land9.jpg", "Residential plots along an access road"],
                ["land36.jpg", "A developing residential area"],
              ].map(([img, alt]) => (
                <img key={img} loading="lazy" src={land + img} alt={alt} />
              ))}
            </Carousel>
            <div>
              <h2>Let us guide you</h2>
              <p>
                Tell us your budget, preferred location and what you want to do
                with the land. We’ll help you compare suitable plots and plan a
                visit.
              </p>
              <ul className="facts">
                {[
                  "Residential plots",
                  "Commercial plots",
                  "Land for investment",
                ].map((s) => (
                  <li key={s}>
                    <Check />
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
      <div className="visit">
        <div className="wrap">
          <div>
            <h2>See the land for yourself</h2>
            <p>
              Walk the plot with our team, check the access road and ask about
              boundaries and documentation.
            </p>
            <CTA href="/contact?request=visit">Book a site visit</CTA>
          </div>
        </div>
      </div>
    </>
  );
}
export function Services() {
  return (
    <section className="wrap space">
      <Label>Why Choose Us</Label>
      <h2>Our Services</h2>
      <p className="sectionIntro">
        From finding land in your preferred area to walking the boundaries, our
        Mbarara team can guide you through each step.
      </p>
      <div className="three services">
        {[
          [
            KeyRound,
            "Buying and selling land",
            "Find land within your budget or let us know about a plot you want to sell.",
            "/sell",
          ],
          [
            Navigation,
            "Guided site visits",
            "Visit the location with our team to see the terrain, nearby development and access roads.",
            "/contact?request=visit",
          ],
          [
            FileText,
            "Documentation support",
            "Ask about survey information, available documents and the next steps for a particular plot.",
            "/faqs",
          ],
        ].map(([Icon, title, desc, url]) => (
          <a key={title} href={url}>
            <Icon />
            <h3>{title}</h3>
            <p>{desc}</p>
            <strong>
              Learn more <ArrowRight size={17} />
            </strong>
          </a>
        ))}
      </div>
    </section>
  );
}
export function Testimonials({ list }) {
  if (!list.length) return null;
  return (
    <section className="wrap quotes">
      <div className="quoteCard">
        <Label>Testimonials</Label>
        <h2>What customers are saying</h2>
        <Carousel label="testimonial" interval={6000}>
          {list.map((t, i) => (
            <div key={t.name + i} className="review">
              <p>{t.text}</p>
              <div>
                <img loading="lazy" src={t.image} alt={t.name} />
                <div>
                  <h3>{t.name}</h3>
                  <small>{t.role}</small>
                </div>
              </div>
            </div>
          ))}
        </Carousel>
      </div>
    </section>
  );
}
export function Team({ list, full = false }) {
  return (
    <section className={full ? "wrap staffPage" : "wrap space"}>
      {full ? (
        <div className="staffIntro">
          <Label>Our Team</Label>
          <h2>Meet the people at Zalseef Estates</h2>
          <p>
            Our team in Mbarara can help you compare plots, arrange a site visit
            or discuss land you want to sell.
          </p>
        </div>
      ) : (
        <>
          <Label>Zalseef Estates</Label>
          <h2>Meet our team</h2>
        </>
      )}
      <div className="people">
        {list.map((p, i) => (
          <div key={i}>
            <div className="staffPhoto">
              <img loading="lazy" src={p.image} alt={p.name} />
            </div>
            <div className="staffCaption">
              <h3>{p.name}</h3>
              <p>{p.role}</p>
              <a
                href={"tel:+" + p.phone}
                aria-label={"Call " + p.name + " on +" + p.phone}
              >
                <Phone size={16} /> +{p.phone}
              </a>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
