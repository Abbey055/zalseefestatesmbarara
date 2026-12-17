import React from "react";
import { ArrowRight } from "lucide-react";
import { Carousel } from "./Carousel";
import { Card, address } from "./site";

export function Information({ plots, children }) {
  const picks = [...plots]
    .sort((a, b) => Number(b.featured) - Number(a.featured))
    .slice(0, 6);
  return (
    <div className="wrap information">
      <article className="pageText">{children}</article>
      <aside className="propertyAside" aria-labelledby="asideTitle">
        <h2 id="asideTitle">Our Properties</h2>
        {picks.length > 0 ? (
          <>
            <Carousel label="property" interval={6000}>
              {picks.map((p) => (
                <Card key={p.id} p={p} />
              ))}
            </Carousel>
            <a className="link" href="/properties">
              View all plots <ArrowRight size={16} />
            </a>
          </>
        ) : (
          <a className="link" href="/contact">
            Ask about availability <ArrowRight size={16} />
          </a>
        )}
      </aside>
    </div>
  );
}

export function AboutPage({ company }) {
  return (
    <>
      <p>{company.about}</p>
      <p>
        Some buyers come to us with a particular neighbourhood in mind. Others
        start with a budget and a plan for a home or business. We help you
        narrow down the choices and arrange a visit so you can see how each plot
        fits your plans.
      </p>
      <h2>We buy and sell land</h2>
      <p>
        Compare <a href="/properties">available plots</a> by location, size and
        asking price. If you have <a href="/sell">land to sell</a>, share its
        location and dimensions with our Mbarara office so we can discuss the
        next steps.
      </p>
      <h2>Vision</h2>
      <p>
        To make land ownership accessible to more people in Mbarara through
        clear information, affordable options and personal guidance.
      </p>
      <h2>Mission</h2>
      <p>
        To help buyers and sellers make informed decisions by bringing local
        knowledge, site visits and property records together.
      </p>
      <h2>Our values</h2>
      <ul>
        <li>
          <strong>Transparency</strong>
          <br />
          We explain the asking price and identify which property documents are
          available for review.
        </li>
        <li>
          <strong>Personal service</strong>
          <br />
          We listen to your plans and budget before suggesting plots to visit.
        </li>
        <li>
          <strong>Practical guidance</strong>
          <br />
          We walk the land with you so you can check access, boundaries and the
          surrounding area.
        </li>
      </ul>
      <a className="link" href="/agents">
        Meet our team <ArrowRight size={16} />
      </a>
    </>
  );
}

export function ServicesPage() {
  return (
    <>
      <h2>We buy and sell land</h2>
      <p>
        Our Mbarara team helps you compare residential and commercial plots by
        location, size and price. You can{" "}
        <a href="/properties">browse available land</a> or{" "}
        <a href="/sell">share a plot you’re selling</a> with our office.
      </p>
      <h2>Guided site visits</h2>
      <p>
        Choose the plots you want to see and{" "}
        <a href="/contact?request=visit">arrange a visit</a> with us. We’ll walk
        the site together, look at the access road and discuss nearby
        development.
      </p>
      <h2>Documentation support</h2>
      <p>
        Give us the plot name so we can identify the available records and
        survey information. We’ll explain what the paperwork covers and which
        details still need confirmation.
      </p>
      <h2>Payment plans</h2>
      <p>
        Ask about the deposit, instalments and payment dates for the plot you’ve
        selected. Our team can{" "}
        <a href="/contact?request=payment">discuss the terms with you</a> before
        you decide.
      </p>
    </>
  );
}

const questions = [
  [
    "How do I arrange a site visit?",
    <>
      Choose an <a href="/properties">available plot</a> and select “Ask about
      this property” to open WhatsApp with its name, location and price. Include
      your preferred visit date so the office can confirm a time.
    </>,
  ],
  [
    "Can I pay in instalments?",
    <>
      Payment terms depend on the plot.{" "}
      <a href="/contact?request=payment">Ask our team</a> about the deposit,
      instalment amounts and dates. You can also review our{" "}
      <a href="/payment">payment options</a>.
    </>,
  ],
  [
    "What documents are available?",
    "Records vary by plot. Send us the plot name or link to ask which documents and survey details are available for review.",
  ],
  [
    "How do I compare locations and prices?",
    <>
      Open the <a href="/properties">properties list</a> and select “Search &
      filter”. Choose an area and your maximum price, then sort the results by
      price.
    </>,
  ],
  [
    "How do I sell my land?",
    <>
      Use the <a href="/sell">seller form</a> to share the location, asking
      price, size and a short description. You can review your message in
      WhatsApp before sending it.
    </>,
  ],
  [
    "Where is the office?",
    <>
      Visit us at {address}. Our <a href="/contact">contact page</a> includes a
      map and our phone number.
    </>,
  ],
];

export function FAQ() {
  return (
    <>
      <p>
        Here are answers to the questions buyers and sellers often ask our
        Mbarara team. For a question about a specific plot, include its name or
        link when you <a href="/contact">contact us</a>.
      </p>
      {questions.map(([q, answer]) => (
        <React.Fragment key={q}>
          <h2>{q}</h2>
          <p>{answer}</p>
        </React.Fragment>
      ))}
    </>
  );
}
