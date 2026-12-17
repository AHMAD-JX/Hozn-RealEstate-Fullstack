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
  return (
    <main>
      <header>
        <strong>⌂ EstateNest</strong>
        <nav>
          {["Explore", "Saved", "Map", "Agent"].map((m) => (
            <button
              className={mode === m ? "on" : ""}
              key={m}
              onClick={() => M(m)}
            >
              {m}
              {m === "Saved" ? " " + saved.length : ""}
            </button>
          ))}
        </nav>
      </header>
      {mode === "Agent" ? (
        <Agent refresh={refresh} />
      ) : (
        <>
          <small>GHANA　 /　 PROPERTY COLLECTION</small>
          <h1>
            {mode === "Saved"
              ? "Compare saved homes"
              : "Where will you call home?"}
          </h1>
          {mode !== "Saved" && (
            <section>
              <select
                aria-label="Location"
                value={city}
                onChange={(e) => C(e.target.value)}
              >
                <option value="">All cities</option>
                {Object.keys(coords).map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <select
                aria-label="Listing type"
                value={kind}
                onChange={(e) => T(e.target.value)}
              >
                <option value="">Rent or buy</option>
                <option>Rent</option>
                <option>Buy</option>
              </select>
              <input
                type="number"
                min="0"
                placeholder="Max budget (GH₵)"
                value={max}
                onChange={(e) => B(e.target.value)}
              />
              <button
                onClick={() => {
                  B("");
                  C("");
                  T("");
                }}
              >
                Clear filters
              </button>
            </section>
          )}
          {mode === "Map" && <MapView homes={list} pick={C} />}
          <p>
            {list.length} sample homes · Illustrative photos · Demo bookings
            only
          </p>
          {!list.length &&
            (mode === "Saved"
              ? "Tap a heart to compare homes here."
              : "Try a different city or budget.")}
          <div className="grid">
            {list.map((h) => (
              <article key={h.id}>
                <img src={"/photo/" + h.pic} alt={h.area + " sample home"} />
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
                  {saved.includes(h.id) ? "♥" : "♡"}
                </button>
                <aside>{h.kind === "Rent" ? "For rent" : "For sale"}</aside>
                <h2>
                  {h.area}, {h.city}
                </h2>
                {h.beds} bedrooms
                <hr />
                <footer>
                  <b>{money(h)}</b>
                  <button
                    onClick={() => {
                      D(h);
                      R("");
                    }}
                  >
                    View ↗
                  </button>
                </footer>
              </article>
            ))}
          </div>
        </>
      )}
      {detail && (
        <dialog
          ref={(d) => {
            if (d && !d.open) d.showModal();
          }}
          onCancel={() => D(null)}
        >
          <button style={{ float: "right" }} onClick={() => D(null)}>
            Close
          </button>
          <h2>{detail.area}</h2>
          <img src={"/photo/" + detail.pic} alt="Sample home" />
          <p>
            {detail.city} · {detail.beds} bedrooms · {money(detail)}
          </p>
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
            Share enquiry via WhatsApp ↗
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
                min={new Date(Date.now() + 86400000).toISOString().slice(0, 10)}
              />
              <button>Request viewing</button>
            </form>
          )}
        </dialog>
      )}
    </main>
  );
}
createRoot(document.querySelector("#root")).render(<App />);
