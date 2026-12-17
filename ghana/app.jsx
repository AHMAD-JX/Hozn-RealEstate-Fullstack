import {
  Heart,
  MapPin,
  Map,
  Grid2x2,
  ArrowUpRight,
  Search,
  BedDouble,
  UserRound,
  House,
  Wallet,
  X,
  MessageCircle,
} from "lucide-react";
import villa from "../public/assets/images/media/img_26.jpg";
import React, { useState as state, useEffect } from "react";
import { createRoot } from "react-dom/client";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./style.css";
const coords = {
  Accra: [5.56, -0.2],
  Tema: [5.67, -0.01],
  Kumasi: [6.69, -1.62],
  Takoradi: [4.9, -1.76],
};
const money = (h) =>
  "GH₵ " + h.price.toLocaleString("en") + (h.kind === "Rent" ? " / month" : "");
async function api(url, data, key) {
  const r = await fetch("/" + url, {
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + key,
    },
    method: data ? "POST" : "GET",
    body: JSON.stringify(data),
  });
  if (!r.ok)
    throw Error(
      r.status === 403
        ? "Agent access disabled or invalid key"
        : "Could not complete request. Check your details.",
    );
  return r.json();
}
function MapView({ homes, pick }) {
  useEffect(() => {
    const map = L.map("map").setView([5.8, -1], 7);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    for (const c in coords) {
      const count = homes.filter((h) => h.city === c).length;
      if (count)
        L.circleMarker(coords[c], {
          radius: 10,
          color: "#135644",
          fillOpacity: 1,
        })
          .bindTooltip(c + " · " + count, { permanent: true })
          .on("click", () => pick(c))
          .addTo(map);
    }
    return () => map.remove();
  }, [homes]);
  return (
    <>
      <p>Select a city marker to filter homes. Markers show city centres.</p>
      <div id="map" />
    </>
  );
}
function Agent({ refresh }) {
  const [key, K] = state(""),
    [data, D] = state();
  async function sync(change) {
    try {
      if (change) await api("agent", change, key);
      D(await api("agent", undefined, key));
      refresh();
    } catch (e) {
      alert(e.message);
    }
  }
  return data ? (
    <>
      <h2>Viewing requests</h2>
      {!data.tours.length && "No requests yet."}
      {data.tours.map((t) => (
        <p key={t.id}>
          #{t.id} {t.area} · {t.day} · {t.status}{" "}
          <button onClick={() => sync({ id: t.id, status: "Approved" })}>
            Approve
          </button>{" "}
          <button onClick={() => sync({ id: t.id, status: "Declined" })}>
            Decline
          </button>
        </p>
      ))}
      <h2>Manage homes</h2>
      {data.homes.map((h) => (
        <form
          key={h.id}
          onSubmit={(e) => {
            e.preventDefault();
            sync({
              id: h.id,
              price: +e.target.price.value,
              active: e.target.active.checked,
            });
          }}
        >
          {h.area}{" "}
          <input
            type="number"
            aria-label="Price"
            name="price"
            required
            min="1"
            defaultValue={h.price}
          />
          <label>
            <input name="active" type="checkbox" defaultChecked={h.active} />{" "}
            Listed
          </label>
          <button>Update</button>
        </form>
      ))}
    </>
  ) : (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        sync();
      }}
    >
      <input
        required
        type="password"
        placeholder="Agent key"
        onChange={(e) => K(e.target.value)}
      />
      <button>Sign in</button>
    </form>
  );
}
function App() {
  const [homes, H] = state([]),
    [city, C] = state(""),
    [kind, T] = state(""),
    [max, B] = state(""),
    [saved, S] = state(JSON.parse(localStorage.nest || "[]")),
    [mode, M] = state("Explore"),
    [detail, D] = state(null),
    [receipt, R] = state("");
  const refresh = () =>
    api("homes")
      .then(H)
      .catch((e) => alert(e.message));
  useEffect(() => {
    refresh();
  }, []);
  const list = homes.filter((h) =>
    mode === "Saved"
      ? saved.includes(h.id)
      : (!city || city === h.city) &&
        (!kind || kind === h.kind) &&
        (!max || h.price <= +max),
  );
  const [sort, setSort] = state("");
  if (sort)
    list.sort((a, b) => (a.price - b.price) * (sort === "low" ? 1 : -1));
  const reset = () => {
    C("");
    T("");
    B("");
    setSort("");
  };
  const browse = (type = "") => {
    reset();
    T(type);
    M("Explore");
  };
  const open = (h) => {
    D(h);
    R("");
  };
  const savedOnly = mode === "Saved";
  return (
    <main>
      <header>
        <button className="brand" onClick={() => browse()}>
          <svg
            width="34"
            height="36"
            viewBox="0 0 34 36"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
          >
            <path d="M2 32V15L17 3l15 12v17H16V21l8-6M9 32V18l10-8" />
          </svg>
          EstateNest
        </button>
        <nav>
          {["", "Buy", "Rent"].map((k) => (
            <button
              key={k}
              className={mode === "Explore" && kind === k ? "active" : ""}
              onClick={() => browse(k)}
            >
              {k || "Explore"}
            </button>
          ))}
          <button
            className={mode === "Map" ? "active" : ""}
            onClick={() => M("Map")}
          >
            Map
          </button>
        </nav>
        <button
          className="saved"
          aria-pressed={savedOnly}
          onClick={() => M("Saved")}
        >
          <Heart fill={savedOnly ? "currentColor" : "none"} />
          Saved {saved.length || ""}
        </button>
        <button className="primary agent" onClick={() => M("Agent")}>
          <UserRound /> Agent
        </button>
      </header>
      {mode === "Agent" ? (
        <div className="desk">
          <small>ESTATENEST / GHANA</small>
          <h1>Agent workspace</h1>
          <Agent refresh={refresh} />
        </div>
      ) : (
        <>
          {mode === "Explore" && (
            <div
              className="hero"
              style={{
                backgroundImage:
                  "linear-gradient(90deg,#071e19c9,transparent 85%),url(" +
                  villa +
                  ")",
              }}
            >
              <small>REAL ESTATE IN GHANA</small>
              <h1>
                Find your place
                <br />
                to call <em>home.</em>
              </h1>
              <p>Explore homes to rent or buy across Ghana.</p>
            </div>
          )}
          {!savedOnly && (
            <form
              className="search"
              onSubmit={(e) => {
                e.preventDefault();
                document
                  .getElementById("results")
                  .scrollIntoView({ behavior: "smooth" });
              }}
            >
              <label>
                <MapPin />
                <span>
                  Location
                  <select value={city} onChange={(e) => C(e.target.value)}>
                    <option value="">All cities</option>
                    {Object.keys(coords).map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </span>
              </label>
              <label>
                <House />
                <span>
                  Listing type
                  <select value={kind} onChange={(e) => T(e.target.value)}>
                    <option value="">Rent or buy</option>
                    <option>Rent</option>
                    <option>Buy</option>
                  </select>
                </span>
              </label>
              <label>
                <Wallet />
                <span>
                  Max budget (GH₵)
                  <input
                    type="number"
                    min="0"
                    placeholder="Any price"
                    value={max}
                    onChange={(e) => B(e.target.value)}
                  />
                </span>
              </label>
              <button className="primary">
                <Search />
                Search
              </button>
            </form>
          )}
          <section id="results">
            <div className="toolbar">
              <h2>
                {savedOnly
                  ? "Saved homes"
                  : city
                    ? "Homes in " + city
                    : kind === "Rent"
                      ? "Homes for rent"
                      : kind
                        ? "Homes for sale"
                        : "Explore homes"}
              </h2>
              {!savedOnly && (max || kind || city) && (
                <button onClick={reset}>
                  Reset <X />
                </button>
              )}
              <select
                aria-label="Sort homes"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="">Featured</option>
                <option value="low">Lowest price</option>
                <option value="high">Highest price</option>
              </select>
              {!savedOnly && (
                <button
                  className="switch"
                  onClick={() => M(mode === "Map" ? "Explore" : "Map")}
                >
                  {mode === "Map" ? (
                    <>
                      <Grid2x2 />
                      Grid
                    </>
                  ) : (
                    <>
                      <Map />
                      Map view
                    </>
                  )}
                </button>
              )}
            </div>
            {mode === "Map" && <MapView homes={list} pick={C} />}
            {!list.length && (
              <p>
                {savedOnly
                  ? "Save homes with the heart icon to compare them here."
                  : "No matches. Try another city or budget."}
              </p>
            )}
            <div className="grid">
              {list.map((h) => (
                <article key={h.id}>
                  <button
                    className="photo"
                    onClick={() => open(h)}
                    aria-label={"View " + h.area}
                  >
                    <img src={"/photo/" + h.pic} alt={h.area} />
                    <aside>{h.kind === "Rent" ? "For rent" : "For sale"}</aside>
                  </button>
                  <button
                    className="heart"
                    aria-label={"Save " + h.area}
                    aria-pressed={saved.includes(h.id)}
                    onClick={() => {
                      const next = saved.includes(h.id)
                        ? saved.filter((i) => i !== h.id)
                        : [...saved, h.id];
                      S(next);
                      localStorage.nest = JSON.stringify(next);
                    }}
                  >
                    <Heart
                      fill={saved.includes(h.id) ? "currentColor" : "none"}
                    />
                  </button>
                  <button className="info" onClick={() => open(h)}>
                    <strong>
                      {h.area}, {h.city}
                    </strong>
                    <ArrowUpRight />
                  </button>
                  <div className="meta">
                    <BedDouble />
                    {h.beds} bedrooms <b>{money(h)}</b>
                  </div>
                </article>
              ))}
            </div>
            <footer>
              EstateNest Ghana　 /　 {list.length} sample homes · Illustrative
              photos · Demo bookings only
            </footer>
          </section>
        </>
      )}
      {detail && (
        <dialog
          ref={(d) => {
            if (d && !d.open) d.showModal();
          }}
          onCancel={() => D(null)}
        >
          <button className="close" aria-label="Close" onClick={() => D(null)}>
            <X />
          </button>
          <img src={"/photo/" + detail.pic} alt={detail.area} />
          <div className="details">
            <small>{detail.kind === "Rent" ? "FOR RENT" : "FOR SALE"}</small>
            <h2>
              {detail.area}, {detail.city}
            </h2>
            <div className="meta">
              <BedDouble />
              {detail.beds} bedrooms<b>{money(detail)}</b>
            </div>
            <a
              href={
                "https://wa.me/?text=" +
                encodeURIComponent(
                  "I’m interested in the EstateNest demo home in " +
                    detail.area +
                    " at " +
                    money(detail),
                )
              }
            >
              <MessageCircle /> Share enquiry via WhatsApp
            </a>
            <h3>Request a demo viewing</h3>
            {receipt || (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    const [t] = await api("tour", {
                      id: detail.id,
                      day: e.target.day.value,
                    });
                    R(
                      "Demo request #" +
                        t.id +
                        " pending. No real appointment booked.",
                    );
                  } catch (e) {
                    alert(e.message);
                  }
                }}
              >
                <input
                  type="date"
                  name="day"
                  required
                  min={new Date(Date.now() + 86400000)
                    .toISOString()
                    .slice(0, 10)}
                />
                <button>Request viewing</button>
              </form>
            )}
          </div>
        </dialog>
      )}
    </main>
  );
}
createRoot(document.querySelector("#root")).render(<App />);
