import React, { useState, useEffect } from "react";
import { Brand, path } from "../site";
import {
  Plus,
  LogOut,
  ArrowUp,
  Trash2,
  ExternalLink,
  Menu,
  X,
  LayoutDashboard,
  MapPinned,
  Inbox,
  Images,
  History,
  House,
  Users,
  Quote,
  Newspaper,
  RefreshCw,
  CalendarDays,
  Save,
  Eye,
  EyeOff,
  ArrowRight,
} from "lucide-react";
import { api, cloud, enabled } from "../data/api";
import {
  Overview,
  Records,
  Enquiries,
  Activity,
  Media,
  statuses,
} from "./Panels";
import "./admin.css";
const labels = {
  overview: "Overview",
  plots: "Plots",
  inbox: "Enquiries",
  media: "Photos",
  activity: "Recent changes",
  home: "Homepage",
  team: "Our team",
  testimonials: "Testimonials",
  updates: "News & updates",
};
const icons = {
  overview: LayoutDashboard,
  plots: MapPinned,
  inbox: Inbox,
  media: Images,
  activity: History,
  home: House,
  team: Users,
  testimonials: Quote,
  updates: Newspaper,
};
const add = {
  plots: "plot",
  team: "team member",
  testimonials: "testimonial",
  updates: "update",
};
function Login({ onLogin }) {
  const [error, warn] = useState(""),
    [working, wait] = useState(false),
    [visible, reveal] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (working) return;
    const form = new FormData(e.currentTarget);
    const password = form.get("password");
    wait(true);
    warn("");
    try {
      await api(
        "login",
        cloud ? { email: form.get("email").trim(), password } : password.trim(),
      );
      onLogin(await api("owner"));
    } catch {
      warn("Sign-in failed. Check your details and try again.");
    } finally {
      wait(false);
    }
  }
  return (
    <div className="estate loginPage">
      <div className="loginCover" aria-hidden="true" />
      <form onSubmit={submit}>
        <Brand />
        <h1>Administrator sign in</h1>
        {enabled ? (
          <>
            {cloud && (
              <label>
                Email address
                <input
                  type="email"
                  name="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                />
              </label>
            )}
            <label htmlFor="account-password">
              {cloud ? "Password" : "Password for this computer"}
            </label>
            <div className="passwordField">
              <input
                id="account-password"
                name="password"
                type={visible ? "text" : "password"}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                aria-label={visible ? "Hide password" : "Show password"}
                onClick={() => reveal((v) => !v)}
              >
                {visible ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
            {error && <p role="alert">{error}</p>}
            <button className="primary" disabled={working}>
              {working ? "Signing in…" : "Sign in"}
              <ArrowRight size={17} />
            </button>
          </>
        ) : (
          <p>Sign-in is unavailable here.</p>
        )}
      </form>
    </div>
  );
}
export default function Owner() {
  const [band, price] = useState(""),
    [order, sort] = useState(""),
    [dirty, setDirty] = useState(false);
  const [data, setData] = useState(),
    [tab, change] = useState("overview"),
    [search, find] = useState(""),
    [status, filter] = useState("All"),
    [menu, setMenu] = useState(false),
    [item, edit] = useState(null),
    [idx, index] = useState(-1),
    [message, notify] = useState(""),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  useEffect(() => {
    document.title = "Management | Zalseef Estates";
    api("owner")
      .then(setData)
      .catch(() => setData(null));
  }, []);
  useEffect(() => {
    if (!data || item || busy) return;
    let active = true;
    const id = setInterval(() => {
      if (!document.hidden)
        api("owner")
          .then((d) => {
            if (active) setData(d);
          })
          .catch(() => {
            if (active) warn("Couldn’t check for changes. Please try again.");
          });
    }, 60000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [data, item, busy]);
  useEffect(() => {
    if (!menu) return;
    const desktop = window.matchMedia("(min-width: 991px)");
    function dismiss(e) {
      if (e.key === "Escape" || desktop.matches) setMenu(false);
    }
    window.addEventListener("keydown", dismiss);
    desktop.addEventListener("change", dismiss);
    return () => {
      window.removeEventListener("keydown", dismiss);
      desktop.removeEventListener("change", dismiss);
    };
  }, [menu]);
  useEffect(() => {
    if (!dirty) return;
    function leaving(e) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", leaving);
    return () => window.removeEventListener("beforeunload", leaving);
  }, [dirty]);
  if (data === undefined)
    return (
      <div className="wrap space" role="status">
        Opening Zalseef Estates…
      </div>
    );
  if (!data) return <Login onLogin={setData} />;
  const plots = tab === "plots",
    home = tab === "home";
  const list = plots ? data.plots : home ? [data.company] : data.company[tab];
  function open(i, target = tab) {
    const blank =
      target === "plots"
        ? {
            id: Date.now(),
            name: "",
            description: "",
            size: "",
            location: "",
            price: "",
            photos: [],
            status: "Draft",
            featured: false,
          }
        : {
            name: "",
            image: "",
            ...(tab === "team"
              ? { role: "", phone: "" }
              : tab === "testimonials"
                ? { role: "", text: "" }
                : { text: "" }),
          };
    if (target !== tab) {
      filter("All");
      sort("");
      price("");
      find("");
    }
    change(target);
    index(i);
    edit(
      i === -1
        ? blank
        : {
            ...(target === "plots"
              ? data.plots
              : target === "home"
                ? [data.company]
                : data.company[target])[i],
          },
    );
    notify("");
    warn("");
    window.scrollTo(0, 0);
  }
  function canLeave() {
    return !dirty || confirm("Leave without saving your changes?");
  }
  function close() {
    if (!canLeave()) return;
    setDirty(false);
    edit(null);
    warn("");
    notify("");
  }
  function changeTab(k) {
    setDirty(false);
    edit(null);
    warn("");
    notify("");
    setMenu(false);
    filter("All");
    sort("");
    price("");
    window.scrollTo(0, 0);
    change(k);
    find("");
    if (k === "home") {
      edit({ ...data.company });
      index(0);
    }
  }
  async function save(remove = false) {
    if (
      remove &&
      !confirm(
        "Delete " + list[idx].name + " from the website? You cannot undo this.",
      )
    )
      return;
    if (!remove) {
      if (
        plots &&
        !["Draft", "Archived"].includes(item.status) &&
        !item.photos.length
      )
        return warn("Add a photo before showing this plot on the website.");
      if (!plots && !home && !item.image)
        return warn("Choose a photo before saving.");
      if (
        tab === "team" &&
        !/^\d{9,15}$/.test(item.phone.replace(/[\s+()-]/g, ""))
      )
        return warn("Enter the phone number with its country code.");
    }
    wait(true);
    notify("");
    warn("");
    try {
      const next = structuredClone({
        plots: data.plots,
        company: data.company,
        version: data.version,
      });
      if (home) next.company = item;
      else {
        const rows = plots ? next.plots : next.company[tab];
        const entry =
          tab === "team"
            ? { ...item, phone: item.phone.replace(/[\s+()-]/g, "") }
            : item;
        if (remove) rows.splice(idx, 1);
        else if (idx === -1) rows.unshift(entry);
        else rows[idx] = entry;
      }
      const result = await api("owner", JSON.stringify(next));
      setData(result);
      setDirty(false);
      filter("All");
      price("");
      sort("");
      edit(home ? result.company : null);
      find("");
      notify(remove ? "Removed from the website." : "Changes saved.");
      window.scrollTo(0, 0);
    } catch (e) {
      warn(
        /Another edit/.test(e.message)
          ? "Someone else saved changes. Reopen this page before editing again."
          : /sign in|session|unauthorized/i.test(e.message)
            ? "Please sign in again to save changes."
            : "Couldn’t save. Check the details and your connection, then try again.",
      );
    } finally {
      wait(false);
    }
  }
  function patch(k, v) {
    setDirty(true);
    warn("");
    edit((prev) => ({ ...prev, [k]: v }));
    notify("");
  }
  function field(k, title, type = "text", required = true) {
    const props = {
      required,
      value: item[k] || "",
      maxLength: 2000,
      onChange: (e) =>
        patch(k, type === "number" ? Number(e.target.value) : e.target.value),
    };
    return (
      <label>
        {title}
        {type === "long" ? (
          <textarea {...props} rows="4" />
        ) : (
          <input
            {...props}
            type={type}
            min={type === "number" ? 1 : undefined}
          />
        )}
      </label>
    );
  }
  const pictures = item
    ? plots
      ? item.photos
      : home
        ? [item.hero, ...(item.heroSlides ?? [])]
        : [item.image].filter(Boolean)
    : [];
  function setPictures([first, ...rest]) {
    setDirty(true);
    warn("");
    if (home) edit((prev) => ({ ...prev, hero: first, heroSlides: rest }));
    else patch("photos", first ? [first, ...rest] : []);
    notify("");
  }
  async function upload(e) {
    const files = [...e.target.files];
    e.target.value = "";
    wait(true);
    warn("");
    try {
      for (const [i, file] of files.entries()) {
        notify("Uploading photo " + (i + 1) + " of " + files.length + "…");
        const { image } = await api("upload", file);
        setDirty(true);
        edit((prev) =>
          plots
            ? { ...prev, photos: [...prev.photos, image] }
            : home
              ? { ...prev, heroSlides: [...(prev.heroSlides ?? []), image] }
              : { ...prev, image },
        );
      }
    } catch {
      warn("Couldn’t add that photo. Try a smaller JPEG or PNG photo.");
    } finally {
      notify("");
      wait(false);
    }
  }

  async function action(route, body) {
    if (route === "logout" && !canLeave()) return;
    if (route === "logout") setDirty(false);
    wait(true);
    warn("");
    notify("");
    try {
      const result = await api(route, body);
      if (route === "logout") location.replace("/manage");
      else {
        setData(result);
        notify(route === "stage" ? "Enquiry updated." : "Up to date.");
      }
    } catch (e) {
      if (route === "logout") setDirty(dirty);
      warn("Couldn’t finish. Check your connection and try again.");
    } finally {
      wait(false);
    }
  }
  const inbox = data.enquiries.filter((e) => e.stage === "New").length;
  const go = (key, state = "All", order = "", band = "") => {
    if (!canLeave()) return;
    changeTab(key);
    filter(state);
    sort(order);
    price(band);
  };
  return (
    <div className={"estate workspace" + (menu ? " menuOpen" : "")}>
      {menu && (
        <button
          className="shade"
          aria-label="Close navigation"
          onClick={() => setMenu(false)}
        />
      )}
      <aside id="ownerMenu" className={menu ? "shown" : ""}>
        <div className="row">
          <Brand />
          <button
            className="menu"
            aria-label="Close menu"
            onClick={() => setMenu(false)}
          >
            <X />
          </button>
        </div>
        {Object.entries(labels).map(([key, label]) => {
          const Icon = icons[key];
          return (
            <React.Fragment key={key}>
              {key === "overview" && <small>Land &amp; customers</small>}
              {key === "home" && <small>Website content</small>}
              <button
                aria-current={tab === key ? "page" : undefined}
                disabled={busy}
                onClick={() => go(key)}
              >
                <Icon size={18} />
                {label}
                {key === "inbox" && inbox > 0 && <b>{inbox}</b>}
              </button>
            </React.Fragment>
          );
        })}
        <button
          className="exit"
          disabled={busy}
          onClick={() => action("logout", "")}
        >
          <LogOut size={17} />
          Sign out
        </button>
      </aside>
      <div className="desk" inert={menu}>
        <div className="bar">
          <Brand />
          <span className="today">
            <CalendarDays size={16} />
            {new Date().toLocaleDateString("en-GB", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
              timeZone: "Africa/Kampala",
            })}
          </span>
          {!item && (
            <button
              disabled={busy}
              onClick={() => action("owner")}
              aria-label="Refresh"
              title="Refresh"
            >
              <RefreshCw size={17} />
              <span>Refresh</span>
            </button>
          )}
          <a href="/" target="_blank" rel="noreferrer">
            View website <ExternalLink size={15} />
          </a>
          <button
            className="menu"
            aria-label="Open menu"
            aria-controls="ownerMenu"
            aria-expanded={menu}
            onClick={() => setMenu(true)}
          >
            <Menu />
          </button>
        </div>
        <main>
          <div className="heading row">
            <h1>
              {item && !home
                ? (idx === -1 ? "Add " : "Edit ") + add[tab]
                : labels[tab]}
            </h1>
            {!item && (add[tab] || tab === "overview") && (
              <button
                className="primary"
                disabled={busy}
                onClick={() => open(-1, tab === "overview" ? "plots" : tab)}
              >
                <Plus size={18} />
                Add {add[tab] || "plot"}
              </button>
            )}
            {item && (
              <button
                className="cancel"
                disabled={busy}
                onClick={() => (home ? go("overview") : close())}
              >
                Cancel
              </button>
            )}
          </div>
          {message && (!item || !busy) && <p role="status">{message}</p>}
          {!item && error && <p role="alert">{error}</p>}
          {item ? (
            <form
              className="panel editor"
              onSubmit={(e) => {
                e.preventDefault();
                save();
              }}
            >
              <fieldset disabled={busy}>
                {home ? (
                  <>
                    {field("headline", "Main headline")}
                    {field("intro", "Introduction", "long")}
                    {field("about", "About Zalseef", "long")}
                  </>
                ) : (
                  field(
                    "name",
                    plots
                      ? "Plot name"
                      : tab === "updates"
                        ? "Headline"
                        : "Full name",
                  )
                )}
                {plots && (
                  <>
                    <div className="pair">
                      {field("location", "Location")}
                      {field("size", "Plot size including units")}
                      {field("price", "Price in UGX", "number")}
                      <label>
                        Availability
                        <select
                          value={item.status}
                          onChange={(e) => patch("status", e.target.value)}
                        >
                          {[
                            "Draft",
                            ...statuses.filter((s) => s !== "Draft"),
                          ].map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      </label>
                    </div>
                    {field("description", "Description", "long", false)}
                    {field("idealFor", "Ideal for (optional)", "text", false)}
                    {field("features", "Features (optional)", "text", false)}
                    <label>
                      Plots left (optional)
                      <input
                        type="number"
                        min="1"
                        step="1"
                        placeholder="Leave blank to show availability"
                        value={item.plotsLeft ?? ""}
                        onChange={(e) =>
                          patch(
                            "plotsLeft",
                            e.target.value === ""
                              ? undefined
                              : Number(e.target.value),
                          )
                        }
                      />
                    </label>
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={item.featured}
                        onChange={(e) => patch("featured", e.target.checked)}
                      />{" "}
                      Feature on the homepage
                    </label>
                  </>
                )}
                {tab === "team" && (
                  <>
                    {field("role", "Role")}
                    {field("phone", "Phone with country code", "tel")}
                  </>
                )}
                {tab === "testimonials" &&
                  field("role", "Location or caption", "text", false)}
                {["testimonials", "updates"].includes(tab) &&
                  field(
                    "text",
                    tab === "updates" ? "Announcement" : "Testimonial",
                    "long",
                  )}
                <label>
                  {plots
                    ? "Add plot photos"
                    : home
                      ? "Add homepage photos"
                      : "Choose a photo"}
                  <input
                    type="file"
                    multiple={plots || home}
                    accept="image/*"
                    onChange={upload}
                  />
                </label>
                {busy && message && <p role="status">{message}</p>}
                <div className="pictures" data-category={tab}>
                  {pictures.map((pic, i) => (
                    <div key={pic}>
                      {(plots || home) && i === 0 && (
                        <strong className="coverLabel">Main photo</strong>
                      )}
                      <img src={pic} alt={"Image " + (i + 1)} />
                      {(plots || home) && (
                        <div className="row">
                          {i > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                setPictures([
                                  pic,
                                  ...pictures.filter((_, n) => n !== i),
                                ])
                              }
                            >
                              <ArrowUp size={16} /> Set as main
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={home && pictures.length === 1}
                            onClick={() =>
                              setPictures(pictures.filter((_, n) => n !== i))
                            }
                          >
                            Remove
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                {plots && (
                  <small>
                    Draft and archived plots stay private. Available plots
                    appear in search. Reserved and sold plots remain accessible
                    by direct link.
                  </small>
                )}
                {error && <p role="alert">{error}</p>}
                <div className="row saveRow">
                  <button type="submit" className="primary">
                    <Save size={17} />
                    {busy ? "Please wait…" : "Save changes"}
                  </button>
                  {plots &&
                    idx >= 0 &&
                    ["Available", "Reserved", "Sold"].includes(
                      list[idx].status,
                    ) && (
                      <a href={path(item)} target="_blank" rel="noreferrer">
                        View plot ↗
                      </a>
                    )}
                  {!home && idx >= 0 && (
                    <button
                      type="button"
                      className="delete"
                      onClick={() => save(true)}
                    >
                      <Trash2 size={16} /> Delete
                    </button>
                  )}
                </div>
              </fieldset>
            </form>
          ) : tab === "overview" ? (
            <Overview {...{ data, go, open, inbox }} />
          ) : tab === "inbox" ? (
            <Enquiries {...{ data, busy, action, status, filter }} />
          ) : tab === "media" ? (
            <Media {...{ data, open }} />
          ) : tab === "activity" ? (
            <Activity data={data} />
          ) : (
            <Records
              {...{
                list,
                data,
                open,
                plots,
                status,
                filter,
                search,
                find,
                band,
                price,
                order,
                sort,
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}
