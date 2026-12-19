import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  House,
  Search,
  Megaphone,
  MessageCircle,
  UserRound,
  MapPin,
  Heart,
  Clock3,
  HandHeart,
  X,
  Settings,
  Flag,
  RefreshCw,
} from "lucide-react";
import { db, check, upload, photoUrl, demoPath, nestedDemo } from "./client";
import config from "./config/appConfig";
import terms from "./config/terms";
import Auth, { Guard, Field } from "./Auth";
import Conversation from "./Conversation";
import { sample, simulate, empty } from "./demo";
import "./style.css";
import Home, { Figures, Masthead, Listing, Impact } from "./Home";
import "./pages.css";
const pk = (t) => new Date(Date.parse(t) + 18e6).toISOString(),
  date = (t) => pk(t).slice(0, 10),
  local = (t) => pk(t).slice(0, 16),
  now = () => new Date().toISOString(),
  time = (t) =>
    new Date(t).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "Asia/Karachi",
    }),
  stamp = (t) => date(t) + " · " + time(t),
  latest = (a, b) => Date.parse(b.created) - Date.parse(a.created);
const nav = {
  Home: House,
  Search,
  Updates: Megaphone,
  Chat: MessageCircle,
  Profile: UserRound,
};
function currentPage() {
  const [path, id] = location.hash.slice(1).split("/");
  return [
    ...Object.keys(nav),
    "Admin",
    "Settings",
    "Member",
    "Notifications",
  ].includes(path)
    ? path + (id ? "/" + id : "")
    : "Home";
}
export function App() {
  const [liveData, set] = useState(() => (db ? empty() : sample())),
    [session, auth] = useState(),
    [uid, switchTo] = useState(db ? null : "me"),
    [route, navigate] = useState(currentPage),
    [modal, open] = useState(),
    [busy, wait] = useState(false),
    [ready, loaded] = useState(!db),
    [error, fail] = useState(""),
    [city, locate] = useState(config.city),
    [query, search] = useState(""),
    [chip, filter] = useState("All"),
    [sort, orderBy] = useState("Newest"),
    [tick, clock] = useState(Date.now()),
    [notice, tell] = useState("");
  const [examples] = useState(sample);
  const account = useRef(),
    running = useRef(false),
    currentCity = useRef();
  const maxDiscount = liveData.rules?.discount ?? config.discount;
  let preview =
    db &&
    !session &&
    !liveData.listings.length &&
    !liveData.ngo_requests.length;
  let data = preview
    ? {
        ...examples,
        announcements: liveData.announcements.length
          ? liveData.announcements
          : examples.announcements,
      }
    : liveData;
  let epoch = useRef(0),
    dialog = useRef(),
    timer = useRef();
  let [page, key] = route.split("/"),
    person = (id) => data.profiles.find((p) => p.id === id),
    me = person(uid),
    role = me?.role,
    admin = role === "Admin",
    verified = me?.status === "Verified",
    seller = role === "Seller",
    buyer = role === "Buyer",
    ngo = role === "NGO";
  function go(path) {
    open(null);
    location.hash = path;
  }
  async function run(fn) {
    if (running.current) return;
    running.current = true;
    wait(true);
    fail("");
    try {
      await fn();
    } catch (e) {
      fail(e.message || String(e));
    } finally {
      running.current = false;
      wait(false);
    }
  }
  async function refresh(s = session, initial = false) {
    if (!db) return;
    const id = ++epoch.current;
    const payload = await check(db.rpc("market_snapshot"));
    if (id !== epoch.current || (s?.user.id ?? null) !== account.current)
      return;
    const own = payload.profiles.find((x) => x.id === s?.user.id);
    if (own && currentCity.current !== own.id) {
      locate(own.city || config.city);
      currentCity.current = own.id;
    }
    if (initial && s && !own) go("Profile");
    set({ ...empty(), ...payload });
    loaded(true);
  }
  useEffect(() => {
    function change() {
      navigate(currentPage());
      open(null);
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", change);
    const interval = setInterval(() => clock(Date.now()), 15000);
    const sub = db?.auth.onAuthStateChange((event, s) => {
      const user = s?.user.id ?? null;
      if (user === account.current) return;
      account.current = user;
      ++epoch.current;
      auth(s);
      switchTo(user);
      set(empty());
      loaded(false);
      if (!user) {
        currentCity.current = null;
        locate(config.city);
      }
      setTimeout(() => refresh(s, true).catch((e) => fail(e.message)), 0);
    });
    return () => {
      clearInterval(interval);
      window.removeEventListener("hashchange", change);
      sub?.data.subscription.unsubscribe();
    };
  }, []);
  useEffect(() => {
    if (!db) return;
    const poll = () => {
      if (!document.hidden && !running.current)
        refresh(session).catch((e) => fail(e.message));
    };
    const t = setInterval(poll, 60000);
    document.addEventListener("visibilitychange", poll);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [session]);
  useEffect(() => {
    if (modal) {
      dialog.current?.showModal();
      if (dialog.current) dialog.current.scrollTop = 0;
    } else dialog.current?.close();
    fail("");
  }, [modal, route]);
  async function act(op, p = {}, next = "", msg = "Saved") {
    if (!me) {
      go("Profile");
      return;
    }
    let result;
    if (db) {
      result = await check(db.rpc("act", { op, p }));
      if (result === "Invalid or locked code") throw Error(result);
      if (op === "settings") locate(p.city);
      try {
        await refresh();
      } catch (e) {
        loaded(false);
        throw Error("Saved. Reload to see your changes.");
      }
    } else set(simulate(data, me, op, p));
    open(null);
    if (next) go(next);
    tell(msg);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => tell(""), 3200);
  }
  let action = (...args) => run(() => act(...args)),
    submit = (fn) => (e) => {
      e.preventDefault();
      let form = e.currentTarget,
        v = Object.fromEntries(new FormData(form));
      if (v.body !== undefined && !v.body.trim()) {
        fail("Enter a message first.");
        return;
      }
      run(async () => {
        await fn(v, form);
        form.reset();
      });
    };
  const org = (id) => [...data.sellers, ...data.ngos].find((o) => o.id === id),
    items = [...data.listings, ...data.ngo_requests].sort(latest),
    item = (id) => items.find((x) => x.id === id),
    fav = (id) =>
      data.favorites.some((f) => f.owner === uid && f.seller === id);
  let active = (l) =>
    !l.paused &&
    !l.removed &&
    l.qty > 0 &&
    Date.parse(l.deadline) > tick &&
    person(l.owner)?.status === "Verified" &&
    (!l.expiry || l.expiry >= date(now()));
  let available = items.filter(
    (l) =>
      active(l) &&
      (city === "All cities" ||
        person(l.owner).city?.toLowerCase() === city.toLowerCase()),
  );
  let stories = available.filter(
    (l) =>
      (l.total ? l.urgent : true) &&
      Date.parse(l.deadline) - tick < config.hours * 36e5,
  );
  let matches = available.filter(
    (l) =>
      (
        l.title +
        " " +
        person(l.owner).name +
        " " +
        (org(l.owner)?.address || "")
      )
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (chip === "All" ||
        (chip === "Open now"
          ? !l.starts || Date.parse(l.starts) <= tick
          : chip === "NGOs"
            ? l.total
            : !l.total)),
  );
  if (sort === "Ending soon")
    matches.sort((a, b) => Date.parse(a.deadline) - Date.parse(b.deadline));
  if (sort === "Lowest price")
    matches.sort((a, b) => (a.price || Infinity) - (b.price || Infinity));
  function name(id) {
    let p = person(id);
    return (
      <button className="name" onClick={() => go("Member/" + id)}>
        {p?.name}
      </button>
    );
  }
  let heart = (id) => (
    <button
      className="heart"
      aria-label={fav(id) ? "Remove favorite" : "Favorite bakery"}
      onClick={() =>
        action(
          "favorite",
          { id },
          "",
          fav(id) ? "Removed from favorites" : "Bakery saved",
        )
      }
    >
      <Heart size={20} fill={fav(id) ? "currentColor" : "none"} />
    </button>
  );
  let report = (kind, id) => (
    <button
      className="muted"
      onClick={() => (me ? open({ type: "report", kind, id }) : go("Profile"))}
    >
      <Flag size={16} />
      Report
    </button>
  );
  const figures = (value) => <Figures>{value}</Figures>;
  function listingDetails(l) {
    let request = !!l.total,
      remaining = Math.ceil((Date.parse(l.deadline) - tick) / 60000),
      until =
        remaining < 60
          ? remaining + " min left"
          : Math.floor(remaining / 60) + "h " + (remaining % 60) + "m left",
      day = (t) =>
        date(t) === date(now())
          ? time(t)
          : new Date(t).toLocaleString("en-US", {
              timeZone: "Asia/Karachi",
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            });
    return (
      <article key={l.id} className="detail">
        <div className="photo">
          <img src={photoUrl(l.photos?.[0])} alt={l.title} />
          <span className={request ? "badge green" : "badge"}>
            {request ? (
              <>
                <HandHeart size={17} /> NGO request
              </>
            ) : (
              Math.round(100 * (1 - l.price / l.original)) + "% off"
            )}
          </span>
          {!request && (buyer || !me) && heart(l.owner)}
        </div>
        <div className="inside">
          <div className="line">
            {name(l.owner)}
            <small>
              {request ? (l.urgent ? "Urgent" : "Request") : l.qty + " left"}
            </small>
          </div>
          <h3>{l.title}</h3>
          {request ? (
            <>
              <div className="need">
                <strong>
                  {l.qty} of {l.total}
                </strong>{" "}
                still needed
              </div>
              <progress max={l.total} value={l.total - l.qty} />
            </>
          ) : (
            <div className="price">
              Rs. {figures(l.price)} <del>Rs. {figures(l.original)}</del>
            </div>
          )}
          <div className="meta">
            <Clock3 size={16} />
            {figures(
              request
                ? "Needed by " + day(l.deadline)
                : "Pickup " + day(l.starts) + " – " + day(l.deadline),
            )}
          </div>
          <p>
            <MapPin size={16} />{" "}
            {[
              org(l.owner)?.address,
              person(l.owner)?.city,
              org(l.owner)?.contact,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <p>
            Deadline {figures(stamp(l.deadline))} PKT{" "}
            {active(l) && <strong> · {figures(until)}</strong>}
          </p>
          {!request && (
            <p>
              Made {l.made} · Expires {l.expiry}
              <br />
              Allergens include {l.allergens}
              <br />
              Pay cash at pickup.{" "}
              {l.unit
                ? "Each reservation includes " + l.unit + "."
                : "One unit per reservation."}
            </p>
          )}
          {l.photos?.slice(1).map((src) => (
            <img
              src={photoUrl(src)}
              loading="lazy"
              alt={l.title}
              key={src}
              width="100%"
            />
          ))}
          {preview ? (
            <>
              <p>
                This is a sample. Try a pickup or donation without placing a
                real order.
              </p>
              <a className="primary demoLink" href={demoPath}>
                Try interactive demo
              </a>
            </>
          ) : !active(l) ? (
            <p>Closed</p>
          ) : request && seller && verified ? (
            <form
              onSubmit={submit((v) =>
                act(
                  "pledge",
                  { id: l.id, qty: +v.qty },
                  "Profile",
                  "Donation pledged",
                ),
              )}
            >
              <Field
                name="qty"
                label="Donation quantity"
                type="number"
                min="1"
                max={l.qty}
              />
              <button className="primary">Pledge donation</button>
            </form>
          ) : !me ? (
            <button className="primary" onClick={() => go("Profile")}>
              Sign in to {request ? "donate" : "reserve"}
            </button>
          ) : !request && buyer ? (
            <button
              disabled={me.blocked}
              className="primary"
              onClick={() =>
                action(
                  "reserve",
                  { id: l.id },
                  "Profile",
                  "Reserved · Your pickup code is in orders",
                )
              }
            >
              {me.blocked
                ? "Reservations restricted"
                : figures("Reserve for Rs. " + l.price)}
            </button>
          ) : (
            <p>
              {request
                ? "Verified bakeries can pledge a donation."
                : "Buyer accounts can reserve this item."}
            </p>
          )}
          {!preview && report(request ? "ngo_requests" : "listings", l.id)}
        </div>
      </article>
    );
  }
  function editor(l = {}) {
    return (
      <section>
        <h2>{ngo ? "Request food" : l.id ? "Edit listing" : "New listing"}</h2>
        <form
          onSubmit={submit(async (v, form) => {
            const files = Array.from(form.elements.photos.files);
            if (files.length > 5) throw Error("Choose up to five photos.");
            let p = {
              id: l.id,
              title: v.title.trim(),
              qty: +v.qty,
              deadline: new Date(v.deadline + ":00+05:00").toISOString(),
              urgent: !!v.urgent,
            };
            if (Date.parse(p.deadline) <= Date.now())
              throw Error("Select a future deadline.");
            if (!ngo) {
              Object.assign(p, {
                original: +v.original,
                price:
                  l.id &&
                  +v.original === l.original &&
                  +v.discount ===
                    Math.round(10000 * (1 - l.price / l.original)) / 100
                    ? l.price
                    : Math.ceil((v.original * (100 - v.discount)) / 100),
                starts: new Date(v.starts + ":00+05:00").toISOString(),
                made: v.made,
                expiry: v.expiry,
                allergens: v.allergens,
              });
              if (
                p.starts >= p.deadline ||
                p.expiry < date(p.deadline) ||
                p.expiry < date(now()) ||
                p.made > date(now())
              )
                throw Error("Check pickup and freshness dates.");
            }
            p.photos = files.length ? [] : l.photos || [];
            for (const file of files)
              p.photos.push(
                db ? await upload(file) : URL.createObjectURL(file),
              );
            await act(ngo ? "request" : "listing", p, "Profile", "Posted");
          })}
        >
          <Field
            label={ngo ? "Food needed" : "Title"}
            name="title"
            maxLength="120"
            defaultValue={l.title}
          />
          <Field
            label="Available units or quantity needed"
            name="qty"
            type="number"
            min="1"
            defaultValue={l.qty}
          />
          <Field
            label={
              l.id
                ? "Replace photos · leave blank to keep current photos"
                : "Photos · up to five"
            }
            name="photos"
            type="file"
            accept="image/*"
            multiple
            required={!ngo && !l.id}
          />
          {ngo ? (
            <label>
              <input type="checkbox" name="urgent" /> Urgent
            </label>
          ) : (
            <>
              <Field
                label="Original price · Rs."
                name="original"
                type="number"
                min="1"
                defaultValue={l.original}
              />
              <Field
                label="Discount (%) · rounds price up to whole rupees"
                name="discount"
                type="number"
                min="0"
                step="any"
                max={maxDiscount}
                defaultValue={
                  l.id
                    ? Math.round(10000 * (1 - l.price / l.original)) / 100
                    : maxDiscount
                }
              />
              <Field
                label="Manufactured"
                name="made"
                type="date"
                max={date(now())}
                defaultValue={l.made}
              />
              <Field
                label="Expires"
                name="expiry"
                type="date"
                min={date(now())}
                defaultValue={l.expiry}
              />
              <Field
                label="Allergens"
                name="allergens"
                defaultValue={l.allergens}
              />
              <Field
                label="Pickup starts · PKT"
                name="starts"
                type="datetime-local"
                defaultValue={l.starts && local(l.starts)}
              />
            </>
          )}
          <Field
            label={ngo ? "Deadline · PKT" : "Pickup ends · PKT"}
            name="deadline"
            type="datetime-local"
            defaultValue={l.deadline && local(l.deadline)}
          />
          <button className="primary">
            {l.id ? "Save changes" : "Publish"}
          </button>
        </form>
      </section>
    );
  }
  function dashboard() {
    return (
      <section>
        <div className="line">
          <h2>{seller ? "Listings" : "Requests"}</h2>
          {verified && (
            <button className="primary" onClick={() => open({ type: "edit" })}>
              {seller ? "Add listing" : "New request"}
            </button>
          )}
        </div>
        {!verified && <p>{me.status} · Team approval is required to post.</p>}
        {items
          .filter((l) => l.owner === uid && !l.removed)
          .map((l) => (
            <div className="row" key={l.id}>
              <b>{l.title}</b> · {l.qty} {ngo ? "still needed" : "left"} ·{" "}
              {l.paused ? "Paused" : active(l) ? "Live" : "Closed"}
              {seller && verified && (
                <div className="actions">
                  <button onClick={() => open({ type: "edit", id: l.id })}>
                    Edit
                  </button>
                  <button onClick={() => action("pause", { id: l.id })}>
                    {l.paused ? "Resume" : "Pause"}
                  </button>
                  <button
                    onClick={() =>
                      confirm("Delete this listing?") &&
                      action("delete", { id: l.id })
                    }
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>
          ))}
      </section>
    );
  }
  let chatLink = (id) => (
    <button onClick={() => go("Chat/" + id)}>
      <MessageCircle size={16} />
      Chat
    </button>
  );
  function orders() {
    let rows = data.orders
      .filter((o) => [o.buyer, o.seller].includes(uid))
      .sort(latest);
    return (
      <section>
        <h2>Orders</h2>
        {!rows.length && <p>No reservations yet.</p>}
        {rows.map((o) => {
          let id = o.id,
            live = ["Reserved", "Ready"].includes(o.status),
            end = Date.parse(o.deadline) <= tick,
            s = org(o.seller);
          return (
            <div className="row pickupRow" key={id}>
              <div className="orderTitle">
                <strong>{o.title}</strong>
                <b>Rs. {figures(o.price)}</b>
              </div>
              <small className={live && !end ? "activeOrder" : ""}>
                {o.status} · Order {id}
              </small>
              {live && end && <p>The pickup window has closed.</p>}
              <div>{name(buyer ? o.seller : o.buyer)}</div>
              <p>{[s?.address, s?.contact].filter(Boolean).join(" · ")}</p>
              <p>Pickup by {figures(stamp(o.deadline))} PKT</p>
              {buyer && live && !end && (
                <h3 className="pickupCode">
                  Pickup code{" "}
                  <strong>
                    {figures(data.codes.find((c) => c.id === id)?.code ?? "—")}
                  </strong>
                </h3>
              )}
              <div className="actions">
                {chatLink(id)}
                {buyer && item(o.item) && !item(o.item).removed && (
                  <button onClick={() => open({ type: "item", id: o.item })}>
                    Food details
                  </button>
                )}
                {buyer &&
                  item(o.item) &&
                  !item(o.item).removed &&
                  report("listings", o.item)}
                {live && !end && (
                  <button onClick={() => action("Cancelled", { id })}>
                    Cancel
                  </button>
                )}
                {seller &&
                  live &&
                  (end ? (
                    <button onClick={() => action("No-show", { id })}>
                      Mark no-show
                    </button>
                  ) : (
                    <>
                      {o.status === "Reserved" && (
                        <button onClick={() => action("Ready", { id })}>
                          Mark ready
                        </button>
                      )}
                      <button onClick={() => open({ type: "code", id })}>
                        Confirm pickup
                      </button>
                    </>
                  ))}
                {o.status === "Collected" &&
                  !data.reviews.some(
                    (r) => r.owner === uid && r.item === id,
                  ) && (
                    <button onClick={() => open({ type: "review", id })}>
                      Review
                    </button>
                  )}
              </div>
            </div>
          );
        })}
      </section>
    );
  }
  function donations() {
    return (
      <section>
        <h2>Donations</h2>
        {data.request_fulfillments
          .filter((f) => [f.seller, f.ngo].includes(uid))
          .sort(latest)
          .map((f) => (
            <div className="row" key={f.id}>
              {name(ngo ? f.seller : f.ngo)}
              <p>
                {f.qty} × {item(f.item)?.title} · {f.status}
              </p>
              <p>{org(ngo ? f.seller : f.ngo)?.contact}</p>
              <div className="actions">
                {chatLink(f.id)}
                {ngo && f.status === "Pledged" && (
                  <button onClick={() => action("receive", { id: f.id })}>
                    Confirm receipt
                  </button>
                )}
              </div>
            </div>
          ))}
        {!data.request_fulfillments.some((f) =>
          [f.seller, f.ngo].includes(uid),
        ) && <p>No donations yet.</p>}
      </section>
    );
  }
  function chats() {
    let rooms = data.chats.filter((c) => [c.a, c.b].includes(uid)),
      c = rooms.find((c) => c.id === key),
      other = (r) => person(r.a === uid ? r.b : r.a)?.name;
    return (
      <section className="inbox">
        <h1>Chat</h1>
        {!rooms.length && (
          <p>Reserve food or pledge a donation to start a conversation.</p>
        )}
        {!c ? (
          rooms.map((r) => {
            const transaction =
              data.orders.find((o) => o.id === r.id) ||
              data.request_fulfillments.find((f) => f.id === r.id);
            const photo = transaction && item(transaction.item)?.photos?.[0];
            return (
              <button
                className="roomLink"
                key={r.id}
                onClick={() => go("Chat/" + r.id)}
              >
                {photo ? (
                  <img src={photoUrl(photo)} alt="" />
                ) : (
                  <MessageCircle size={30} />
                )}
                <span>
                  <strong>{other(r)}</strong>
                  <span>{r.topic}</span>
                </span>
                <small>{r.id.slice(0, 7)}</small>
              </button>
            );
          })
        ) : (
          <>
            <button className="allRooms" onClick={() => go("Chat")}>
              All conversations
            </button>
            <h3>
              {other(c)} · {c.topic}
            </h3>
            <Conversation
              key={c.id}
              room={c.id}
              uid={uid}
              history={data.messages}
              report={report}
              stamp={stamp}
              fail={fail}
              send={(fn) =>
                submit(
                  db
                    ? fn
                    : (v) =>
                        act("message", { id: c.id, body: v.body }, "", "Sent"),
                )
              }
            />
          </>
        )}
      </section>
    );
  }

  function profile(p) {
    if (!p) return <section>Profile unavailable</section>;
    let self = p.id === uid,
      reviews = data.reviews.filter((r) => r.target === p.id);
    return (
      <>
        <section className="profileLead">
          <div className="line">
            <h1>{p.name}</h1>
            {self ? (
              <button onClick={() => go("Settings")}>
                <Settings size={19} />
                Settings
              </button>
            ) : (
              buyer && p.role === "Seller" && heart(p.id)
            )}
          </div>
          <p>{[p.role, p.city, p.status].filter(Boolean).join(" · ")}</p>
          {self && buyer && <Impact data={data} me={me} />}
          {self &&
            data.penalties
              .filter((x) => x.owner === uid && x.active)
              .map((x) => <p key={x.id}>Warning · {x.body}</p>)}
          {self && p.blocked && (
            <p>Reservation access suspended pending review.</p>
          )}
          <details>
            <summary>
              {reviews.length
                ? "★ " +
                  (
                    reviews.reduce((n, r) => n + Number(r.rating), 0) /
                    reviews.length
                  ).toFixed(1) +
                  " · " +
                  reviews.length +
                  (reviews.length === 1 ? " review" : " reviews")
                : "No reviews yet"}
            </summary>
            {reviews.map((r) => (
              <div className="row" key={r.id}>
                ★ {r.rating} · {r.body} {report("reviews", r.id)}
              </div>
            ))}
          </details>
          {self && db && (
            <p>
              <a className="demoLink" href={demoPath}>
                Try the interactive demo
              </a>
            </p>
          )}
          {self && admin && (
            <button className="primary" onClick={() => go("Admin")}>
              Admin panel
            </button>
          )}
        </section>
        {self ? (
          <div className="profileColumns">
            {(seller || ngo) && dashboard()}
            {(seller || buyer) && orders()}
            {(seller || ngo) && donations()}
            {buyer && (
              <section className="favorites">
                <h2>Favorite bakeries</h2>
                {data.profiles
                  .filter((x) => fav(x.id))
                  .map((x) => (
                    <div className="line" key={x.id}>
                      {name(x.id)}
                      {heart(x.id)}
                    </div>
                  ))}
                {!data.favorites.some((f) => f.owner === uid) && (
                  <p>Tap a heart to follow a bakery.</p>
                )}
              </section>
            )}
          </div>
        ) : (
          <div className="bazaarList">
            {items
              .filter((l) => active(l) && l.owner === p.id)
              .map((item) => (
                <Listing
                  key={item.id}
                  {...{ item, person, org, time, go, open, heart, me }}
                />
              ))}
          </div>
        )}
      </>
    );
  }
  function settings() {
    return (
      <section>
        <h2>Settings</h2>
        <p>{session?.user.email}</p>
        {session && (
          <details>
            <summary>Account ID</summary>
            <p>{uid}</p>
          </details>
        )}
        <form
          onSubmit={submit((v) =>
            act("settings", { city: v.city, alerts: !!v.alerts }, "Profile"),
          )}
        >
          <Field
            label="City for nearby listings"
            name="city"
            defaultValue={me.city}
          />
          <label>
            <input type="checkbox" name="alerts" defaultChecked={me.alerts} />{" "}
            Notify me about nearby and favorite bakeries
          </label>
          <button className="primary">Save</button>
        </form>
        {db && (
          <>
            <form
              onSubmit={submit(async (v) => {
                await check(db.auth.updateUser({ password: v.password }));
                tell("Password changed");
                setTimeout(() => tell(""), 3000);
              })}
            >
              <Field
                label="New password · 10+ characters, mixed case and number"
                name="password"
                type="password"
                pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{10,}"
              />
              <button>Change password</button>
            </form>
            <button
              onClick={() =>
                run(async () => {
                  await check(db.auth.signOut());
                  go("Home");
                })
              }
            >
              Sign out
            </button>
          </>
        )}
        <details>
          <summary>Terms of service</summary>
          {terms}
        </details>
        <p>
          {config.stage} · {data.rules?.misses ?? config.noShows} missed pickups
          restrict reservations.
        </p>
      </section>
    );
  }
  function news(alerts) {
    let rows = alerts
      ? data.notifications.filter((n) => n.owner === uid)
      : data.announcements;
    return (
      <section className="newsPage">
        <h1>{alerts ? "Notifications" : "Updates"}</h1>
        {!rows.length && (
          <p>{alerts ? "No new bakery alerts." : "No announcements yet."}</p>
        )}
        {[...rows].sort(latest).map((r, i) => (
          <div className="row" key={r.id ?? i}>
            <time dateTime={r.created}>
              {figures(
                new Date(r.created).toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  timeZone: "Asia/Karachi",
                }),
              )}
              <small>{figures(time(r.created))}</small>
            </time>
            <p>{r.body}</p>
            {r.item && item(r.item) && (
              <button onClick={() => open({ type: "item", id: r.item })}>
                View listing
              </button>
            )}
          </div>
        ))}
      </section>
    );
  }
  function panel() {
    return (
      <>
        <section>
          <h2>Admin panel</h2>
          <form onSubmit={submit((v) => act("announce", v))}>
            <Field name="body" label="Announcement" />
            <button className="primary">Post to Updates</button>
          </form>
        </section>
        <section>
          <h2>Reports</h2>
          {!data.reports.some((r) => !r.resolved) && <p>No open reports.</p>}
          {data.reports
            .filter((r) => !r.resolved)
            .map((r) => {
              let target = data[r.kind]?.find?.((x) => x.id === r.item);
              return (
                <div className="row" key={r.id}>
                  <b>
                    {r.kind} · {r.body}
                  </b>
                  <p>
                    {target?.title || target?.body} ·{" "}
                    {person(target?.owner)?.name}
                  </p>
                  <div className="actions">
                    {target?.title && (
                      <button
                        onClick={() => open({ type: "item", id: r.item })}
                      >
                        Inspect
                      </button>
                    )}
                    <button onClick={() => action("remove", { id: r.id })}>
                      Remove content
                    </button>
                    <button onClick={() => action("resolve", { id: r.id })}>
                      Dismiss
                    </button>
                  </div>
                </div>
              );
            })}
        </section>
        <section>
          <h2>Missed pickups</h2>
          {!data.orders.some((o) => o.status === "No-show") && (
            <p>No missed pickups.</p>
          )}
          {data.orders
            .filter((o) => o.status === "No-show")
            .sort(latest)
            .map((o) => (
              <div key={o.id} className="row">
                {name(o.buyer)} · {o.title} · {name(o.seller)}
                <p>
                  {stamp(o.deadline)} PKT · Order {o.id}
                </p>
                <small>
                  {data.penalties.some((x) => x.order_id === o.id && x.active)
                    ? "Active penalty"
                    : "Reviewed"}
                </small>
              </div>
            ))}
        </section>
        <section>
          <h2>Verification and access</h2>
          {data.profiles
            .filter((x) => x.role !== "Admin")
            .map((p) => {
              let id = p.id,
                a = org(id);
              return (
                <div className="row" key={id}>
                  {name(id)} · {p.role} · {p.status} {p.blocked && "Restricted"}
                  <p>
                    {a?.address} {a?.contact}
                  </p>
                  {data.penalties
                    .filter((x) => x.owner === id && x.active)
                    .map((x) => (
                      <p key={x.id}>
                        {x.body} · {stamp(x.created)}
                      </p>
                    ))}
                  <div className="actions">
                    {p.status === "Pending" && (
                      <>
                        <button
                          onClick={() =>
                            run(async () => {
                              if (!db) {
                                open({ type: "proof", id });
                                return;
                              }
                              let url = await check(
                                db.storage
                                  .from("proofs")
                                  .createSignedUrl(a.proof, 90),
                              );
                              location.assign(url.signedUrl);
                            })
                          }
                        >
                          Open proof
                        </button>
                        <button onClick={() => action("Verified", { id })}>
                          Approve
                        </button>
                        <button onClick={() => action("Rejected", { id })}>
                          Reject
                        </button>
                      </>
                    )}
                    {p.role === "Seller" && p.status === "Verified" && (
                      <button
                        onClick={() =>
                          confirm(
                            "Record expired food? A second warning suspends the bakery.",
                          ) && action("warning", { id })
                        }
                      >
                        Expired food warning
                      </button>
                    )}
                    {(p.blocked ||
                      p.status === "Suspended" ||
                      data.penalties.some(
                        (x) => x.owner === id && x.active,
                      )) && (
                      <button onClick={() => action("restore", { id })}>
                        Clear penalties and restore
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
        </section>
      </>
    );
  }
  function popup() {
    if (!modal) return null;
    let { type, id, kind } = modal,
      l = item(id);
    switch (type) {
      case "demo":
        return demoControls;
      case "item":
        return l ? listingDetails(l) : "Unavailable";
      case "proof":
        return (
          <>
            <h2>Sample application</h2>
            <p>
              {person(id)?.name} · {org(id)?.address}
            </p>
            <p>
              Bakery registration and pickup address submitted for review. This
              fictional application has no real documents.
            </p>
          </>
        );
      case "edit":
        return editor(l);
      case "city":
      case "sort":
        return (
          <>
            <h2>{type === "city" ? "Choose city" : "Sort by"}</h2>
            {(type === "city"
              ? [
                  ...new Set([
                    "All cities",
                    "Lahore",
                    "Karachi",
                    "Islamabad",
                    "Rawalpindi",
                    ...data.profiles.map((p) => p.city).filter(Boolean),
                  ]),
                ]
              : ["Newest", "Ending soon", "Lowest price"]
            ).map((x) => (
              <button
                className="row"
                key={x}
                onClick={() => {
                  (type === "city" ? locate : orderBy)(x);
                  open(null);
                }}
              >
                {x}
              </button>
            ))}
          </>
        );
      case "code":
        return (
          <form onSubmit={submit((v) => act("Collected", { id, ...v }))}>
            <Field
              name="code"
              label="Buyer’s six-digit pickup code"
              pattern="[0-9]{6}"
            />
            <button className="primary">Mark collected</button>
          </form>
        );
      default:
        return (
          <form onSubmit={submit((v) => act(type, { id, kind, ...v }))}>
            {type === "review" && (
              <Field
                type="number"
                label="Rating out of five"
                name="rating"
                min="1"
                max="5"
              />
            )}
            <Field
              name="body"
              label={type === "report" ? "Reason for reporting" : "Your review"}
            />
            <button className="primary">Submit</button>
          </form>
        );
    }
  }
  let login = <Auth key={uid || "guest"} {...{ session, run, refresh }} />,
    errorBox = error && (
      <div role="alert">
        {error}{" "}
        {db && !ready && (
          <button onClick={() => run(() => refresh(session, true))}>
            <RefreshCw size={16} />
            Try again
          </button>
        )}
      </div>
    );
  const navigation = (
    <nav aria-label="Main">
      {Object.entries(nav).map(([n, I]) => (
        <button
          key={n}
          aria-current={page === n ? "page" : undefined}
          className={page === n ? "current" : ""}
          onClick={() => {
            search("");
            filter("All");
            if (n === "Home" || n === "Search") {
              orderBy("Newest");
              window.scrollTo(0, 0);
            }
            go(n);
          }}
        >
          <I size={23} />
          {n}
        </button>
      ))}
    </nav>
  );
  const demoControls = (
    <div className="demoBar">
      <div>
        <strong>Demo mode</strong>
        <small>Fictional data · resets on refresh</small>
      </div>
      <label>
        View as
        <select
          aria-label="Demo account"
          value={uid}
          onChange={(e) => {
            const target = person(e.target.value);
            switchTo(target.id);
            locate(target.city);
            search("");
            filter("All");
            orderBy("Newest");
            go(
              target.role === "Admin"
                ? "Admin"
                : target.role === "Buyer"
                  ? "Home"
                  : "Profile",
            );
          }}
        >
          {["Buyer", "Seller", "NGO", "Admin"].map((role) => (
            <optgroup label={role} key={role}>
              {data.profiles
                .filter((x) => x.role === role && x.id !== "pending")
                .map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.role} · {p.name}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>
      {nestedDemo ? (
        <a href={import.meta.env.DEV ? "./" : "../"}>Exit demo</a>
      ) : (
        <button onClick={() => location.reload()}>Reset demo</button>
      )}
    </div>
  );
  const searchPage = page === "Search";
  return (
    <>
      {page === "Home" || searchPage ? (
        <Home
          key={page}
          searchPage={searchPage}
          {...{
            city,
            locate,
            person,
            org,
            matches,
            stories,
            query,
            search,
            chip,
            filter,
            orderBy,
            sort,
            me,
            go,
            open,
            data,
            preview,
            ready,
            time,
            navigation,
            errorBox,
            heart,
            modal,
          }}
        />
      ) : (
        <div className="bazaar">
          <Masthead
            {...{ city, me, go, open, navigation, data }}
            reset={() => {
              filter("All");
              search("");
              orderBy("Newest");
              go("Home");
            }}
          />
          <main className="marketWidth pages">
            {!modal && errorBox}
            {page === "Updates" ? (
              news(false)
            ) : page === "Member" ? (
              profile(person(key))
            ) : (
              <Guard
                me={me}
                roles={
                  page === "Admin"
                    ? ["Admin"]
                    : ["Buyer", "NGO", "Seller", "Admin"]
                }
                login={
                  me ? (
                    <section>Access restricted</section>
                  ) : !ready ? (
                    "Loading…"
                  ) : (
                    login
                  )
                }
              >
                {me &&
                  (page === "Admin"
                    ? admin && panel()
                    : page === "Chat"
                      ? chats()
                      : page === "Settings"
                        ? settings()
                        : page === "Notifications"
                          ? news(true)
                          : profile(me))}
              </Guard>
            )}
          </main>
        </div>
      )}
      <dialog
        className="bazaarDialog"
        aria-label={
          {
            demo: "Demo mode",
            item: "Listing details",
            sort: "Sort by",
            city: "Choose city",
          }[modal?.type] || "Details"
        }
        ref={dialog}
        onCancel={() => open(null)}
        onClick={(e) => {
          if (e.target === dialog.current) open(null);
        }}
      >
        <div>
          <button
            className="close"
            aria-label="Close"
            onClick={() => open(null)}
          >
            <X size={19} />
          </button>
          {errorBox}
          {popup()}
          {busy && <div className="loading" aria-label="Working" />}
        </div>
      </dialog>
      {busy && <div className="loading" />}
      {notice && (
        <output
          className={
            notice.startsWith("Reserved") ? "orderStamp" : "bazaarNotice"
          }
        >
          {notice}
        </output>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
