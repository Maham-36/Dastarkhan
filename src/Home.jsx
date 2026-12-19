import React, { useState, useRef, useEffect } from "react";
import {
  MapPin,
  Bell,
  ChevronDown,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
  Star,
  Clock3,
  Timer,
  Leaf,
  HandHeart,
  SlidersHorizontal,
  UserRound,
} from "lucide-react";
import { db, demoPath, photoUrl } from "./client";
import { Bowl, Steam, ShopSign, RotiStack } from "./BazaarArt";
import DastarkhanLogo from "./DastarkhanLogo";
import "./home.css";

// Hind Latin has proportional figures only. Reserve one fixed-width slot per digit.
export function Figures({ children }) {
  return (
    <span className="figures">
      {String(children)
        .split(/(\d)/)
        .map((part, i) => (i % 2 ? <span key={i}>{part}</span> : part))}
    </span>
  );
}

export function Masthead({ city, me, go, open, navigation, data, reset }) {
  const notifications = data.notifications.filter(
    (n) => n.owner === me?.id,
  ).length;
  return (
    <header className="marketHeader">
      <div className="marketWidth topLine">
        <button
          className="marketBrand"
          aria-label="Dastarkhan home"
          onClick={() => {
            reset();
            window.scrollTo(0, 0);
          }}
        >
          <DastarkhanLogo />
        </button>
        {navigation}
        <div className="marketAccount">
          <button
            aria-label={"City · " + city}
            className="placeButton"
            onClick={() => open({ type: "city" })}
          >
            <MapPin size={18} />
            <span>{city}</span>
            <ChevronDown size={15} />
          </button>
          <button
            className="bellButton"
            onClick={() => go("Notifications")}
            aria-label={
              notifications
                ? "Notifications, " + notifications
                : "Notifications"
            }
          >
            <Bell size={22} />
            {notifications > 0 && <span>{notifications}</span>}
          </button>
          {db ? (
            <a href={demoPath} className="tryDemo">
              Try demo
            </a>
          ) : (
            <button
              className="demoSwitch"
              onClick={() => open({ type: "demo" })}
              aria-label="Demo mode, change account"
              title="Fictional data · switch roles or reset"
            >
              <span>{me ? me.name.charAt(0) : <UserRound size={16} />}</span>
              Demo
              <ChevronDown size={15} />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

function Countdown({ deadline }) {
  const [seconds, update] = useState(() =>
    Math.ceil((Date.parse(deadline) - Date.now()) / 1000),
  );
  const [quiet, setQuiet] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setQuiet(motion.matches);
    motion.addEventListener("change", onChange);
    const refresh = () =>
      update(Math.ceil((Date.parse(deadline) - Date.now()) / 1000));
    refresh();
    const timer = setInterval(refresh, quiet ? 15000 : 1000);
    return () => {
      clearInterval(timer);
      motion.removeEventListener("change", onChange);
    };
  }, [deadline, quiet]);
  const digits = [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ].map((n) => String(n).padStart(2, "0"));
  return (
    <span
      className={"remaining" + (seconds < 1800 ? " urgent" : "")}
      role="timer"
      aria-live="off"
    >
      <Timer size={19} />
      <Figures>
        {seconds <= 0
          ? "Ended"
          : quiet
            ? Math.ceil(seconds / 60) + " min left"
            : digits.join(":") + " left"}
      </Figures>
    </span>
  );
}

const discount = (l) => Math.round((1 - l.price / l.original) * 100);
function Money({ item }) {
  return (
    <div className="money">
      <strong>
        Rs. <Figures>{item.price}</Figures>
      </strong>
      {item.unit && <span className="perUnit">/ {item.unit}</span>}
      {item.original > item.price && (
        <>
          <del>
            Rs. <Figures>{item.original}</Figures>
          </del>
          <span className="bargain">{discount(item)}% off</span>
        </>
      )}
    </div>
  );
}

function Feature({ item, company, area, show, go }) {
  const lastWord = item.title.lastIndexOf(" ");
  return (
    <article className="specialBoard">
      <span className="wheatRule" aria-hidden="true">
        <svg width="58" height="18" viewBox="0 0 58 18" fill="currentColor">
          <path d="M24 9 29 3 34 9 29 15Z" />
          <path d="M20 8Q10 8 8 2Q17 2 20 8M20 10Q10 10 8 16Q17 16 20 10M38 8Q48 8 50 2Q41 2 38 8M38 10Q48 10 50 16Q41 16 38 10" />
          <path fill="var(--saffron)" d="M27 9 29 6 31 9 29 12Z" />
        </svg>
      </span>
      <button
        className="mainDish"
        onClick={show}
        aria-label={"View " + item.title}
      >
        <img src={photoUrl(item.photos?.[0])} alt="" fetchPriority="high" />
      </button>
      <div className="specialCopy">
        <div className="kicker">{item.hot && <Steam />}Deal of the hour</div>
        <h2>
          {lastWord > 0 ? (
            <>
              {item.title.slice(0, lastWord)}{" "}
              <em>{item.title.slice(lastWord + 1)}</em>
            </>
          ) : (
            item.title
          )}
        </h2>
        <div className="merchantLine">
          <button onClick={() => go("Member/" + item.owner)}>{company}</button>
          {area && (
            <span className="walk">
              {area}
              {item.km && " · " + item.km + " km"}
            </span>
          )}
        </div>
        {item.description && <p className="dishNote">{item.description}</p>}
        <Money item={item} />
        <div className="specialAction">
          <button className="actionInk" onClick={show}>
            View deal <ArrowRight size={19} />
          </button>
          <Countdown key={item.id} deadline={item.deadline} />
        </div>
      </div>
    </article>
  );
}

function Ticket({ item, company, area, time, show, go, controls }) {
  const given = item.total - item.qty;
  return (
    <article className="requestTicket paper">
      <div className="ticketHead">
        <span className="kicker">
          <HandHeart size={21} /> NGO request
        </span>
      </div>
      <h2>{item.title}</h2>
      <div className="charityLine">
        <button onClick={() => go("Member/" + item.owner)}>{company}</button>
        <span>·</span> {area}
      </div>
      <div className="progressLine">
        <RotiStack value={given} total={item.total} />
        <div>
          <strong>
            {given} <span>of {item.total}</span>
          </strong>{" "}
          pledged
          <span className="stillNeeded">{item.qty} still needed</span>
        </div>
      </div>
      <div className="requestedTime">
        <Clock3 size={16} />
        <Figures>{"Needed by " + time(item.deadline)}</Figures>
      </div>
      <div className="ticketStub">
        <button className="ticketAction" onClick={show}>
          View request <ArrowRight size={18} />
        </button>
        {controls}
      </div>
    </article>
  );
}

function useRail(count) {
  const rail = useRef(null);
  const [edges, setEdges] = useState([false, false]);
  const check = () => {
    if (!rail.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = rail.current;
    setEdges([scrollLeft > 2, scrollLeft + clientWidth < scrollWidth - 2]);
  };
  useEffect(() => {
    const observer = new ResizeObserver(check);
    observer.observe(rail.current);
    check();
    return () => observer.disconnect();
  }, [count]);
  function move(direction) {
    const el = rail.current;
    el.scrollBy({
      left:
        direction *
        (el.children[0].offsetWidth +
          parseFloat(getComputedStyle(el).columnGap)) *
        Math.max(
          1,
          Math.floor((el.clientWidth + 1) / el.children[0].offsetWidth),
        ),
    });
  }
  return { rail, edges, check, move };
}

function ShopRail({ shops, person, show }) {
  const { rail, edges, check, move } = useRail(shops.length);
  return (
    <div className="shopBazaar" role="region" aria-label="Local shops">
      <div className="shopRail" ref={rail} onScroll={check}>
        {shops.map((item, i) => (
          <button
            key={item.owner}
            onClick={() => show(item)}
            aria-label={person(item.owner).name + " · " + item.title}
          >
            <ShopSign name={person(item.owner).name} index={i} />
          </button>
        ))}
      </div>
      {edges[0] && (
        <button
          className="railPrev railArrow"
          aria-label="Previous shops"
          onClick={() => move(-1)}
        >
          <ChevronLeft size={19} />
        </button>
      )}
      {edges[1] && (
        <button
          className="railNext railArrow"
          aria-label="More shops"
          onClick={() => move(1)}
        >
          <ChevronRight size={19} />
        </button>
      )}
    </div>
  );
}

function FoodCard({ item, company, area, show, go, heart, buyer, time }) {
  return (
    <article className="snackCard">
      <button
        className="snackPicture"
        onClick={show}
        aria-label={"View " + item.title}
      >
        <img src={photoUrl(item.photos?.[0])} loading="lazy" alt="" />
      </button>
      <div className="snackBody">
        <div className="dishTitle">
          <h3>
            <button onClick={show}>{item.title}</button>
          </h3>
          {buyer && heart(item.owner)}
        </div>
        <div className="shopInfo">
          <button onClick={() => go("Member/" + item.owner)}>{company}</button>
          {item.km ? (
            <span>· {item.km} km</span>
          ) : (
            area && <span>· {area}</span>
          )}
          {item.rating && (
            <span className="starRating">
              <Star size={13} aria-label="Rating" />
              {item.rating.toFixed(1)}
            </span>
          )}
        </div>
        <Money item={item} />
        <div className="snackFoot">
          <Clock3 size={15} />
          <Figures>
            {Date.parse(item.starts) > Date.now()
              ? "Pickup from " + time(item.starts)
              : "Pickup by " + time(item.deadline)}
          </Figures>
          <span>·</span> {item.qty} left
        </div>
      </div>
    </article>
  );
}

export function Impact({ data, me }) {
  if (me?.role !== "Buyer") return null;
  const collected = data.orders.filter(
    (o) => o.buyer === me.id && o.status === "Collected",
  );
  const weights = collected.map(
    (o) => data.listings.find((l) => l.id === o.item)?.grams,
  );
  const known =
    weights.length > 0 && weights.every((n) => Number.isFinite(n) && n > 0);
  return (
    <aside className="impact">
      <Leaf size={19} />
      {known ? (
        <span>
          You saved{" "}
          <b>{(weights.reduce((a, b) => a + b, 0) / 1000).toFixed(1)} kg</b> of
          food
        </span>
      ) : (
        <span>
          <b>{collected.length}</b>{" "}
          {collected.length === 1 ? "pickup" : "pickups"} completed
        </span>
      )}
    </aside>
  );
}

const tabs = [
  ["All", "All"],
  ["Sellers", "Deals"],
  ["NGOs", "NGO requests"],
  ["Open now", "Open now"],
];

function Nearby({ children }) {
  const { rail, edges, check, move } = useRail(children.length);
  return (
    <div className="nearby" role="region" aria-label="Nearby deals">
      <div className="dealsRail" ref={rail} onScroll={check}>
        {children}
      </div>
      {edges[0] && (
        <button
          className="dealPrev railArrow"
          aria-label="Previous deals"
          onClick={() => move(-1)}
        >
          <ChevronLeft size={19} />
        </button>
      )}
      {edges[1] && (
        <button
          className="dealNext railArrow"
          aria-label="More deals"
          onClick={() => move(1)}
        >
          <ChevronRight size={19} />
        </button>
      )}
    </div>
  );
}

export function Listing({ item, person, org, time, go, open, heart, me }) {
  const props = {
    item,
    company: person(item.owner).name,
    area: org(item.owner)?.address || person(item.owner).city,
    time,
    go,
    show: () => open({ type: "item", id: item.id }),
  };
  return item.total ? (
    <Ticket {...props} />
  ) : (
    <FoodCard {...props} heart={heart} buyer={!me || me.role === "Buyer"} />
  );
}

export default function Home(props) {
  const {
    city,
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
    open,
    go,
    data,
    preview,
    ready,
    time,
    errorBox,
    heart,
    modal,
    locate,
    searchPage,
  } = props;
  const [slide, select] = useState(0);
  const [searching, expandSearch] = useState(false);
  const searchBox = useRef(null);
  const searchToggle = useRef(null);
  const toggleSearch = () => {
    if (searching || query) {
      search("");
      expandSearch(false);
      searchToggle.current?.focus();
    } else {
      expandSearch(true);
      requestAnimationFrame(() => searchBox.current?.focus());
    }
  };
  const board = !searchPage && !query && chip === "All" && sort === "Newest";
  const seenShops = new Set();
  const shops = stories.filter((s) => {
    if (s.total || seenShops.has(s.owner)) return false;
    seenShops.add(s.owner);
    return true;
  });
  const deal =
      matches.find((l) => l.featured && !l.total) ??
      matches.find((l) => !l.total),
    requests = matches.filter((l) => l.total);
  const pos = slide % Math.max(1, requests.length),
    request = requests[pos];
  const show = (item) => open({ type: "item", id: item.id });
  const details = (item) => ({
    item,
    company: person(item.owner).name,
    area: org(item.owner)?.address || person(item.owner).city,
    time,
    go,
    show: () => show(item),
  });
  const reset = () => {
    search("");
    filter("All");
    orderBy("Newest");
    select(0);
    expandSearch(false);
  };
  const remaining = board
    ? matches.filter((l) => l !== deal && !l.total)
    : matches;
  const listingCards = remaining.map((item) => (
    <Listing
      key={item.id}
      {...{ item, person, org, time, go, open, heart, me }}
    />
  ));
  const pages = requests.length > 1 && (
    <div className="ticketPages">
      <button
        aria-label="Previous request"
        onClick={() => select((pos + requests.length - 1) % requests.length)}
      >
        <ChevronLeft size={17} />
      </button>
      <span aria-live="polite">
        {pos + 1} / {requests.length}
      </span>
      <button
        aria-label="Next request"
        onClick={() => select((pos + 1) % requests.length)}
      >
        <ChevronRight size={17} />
      </button>
    </div>
  );
  return (
    <div className={searchPage ? "bazaar searchPage" : "bazaar"}>
      <Masthead
        {...props}
        reset={() => {
          reset();
          if (searchPage) go("Home");
        }}
      />
      <main className="marketWidth">
        {!modal && errorBox}
        {preview && (
          <div className="sampleNotice">
            Sample feed · Switch to the demo to try a pickup or donation.
          </div>
        )}
        {board && deal && <Feature {...details(deal)} />}
        <div
          className={
            "foodTools" + (searchPage || searching || query ? " searching" : "")
          }
        >
          <div className="foodHeading">
            <h1>
              {query
                ? "Search results"
                : chip === "NGOs"
                  ? "NGO requests"
                  : searchPage
                    ? "Search"
                    : "Food near you"}
            </h1>
          </div>
          <div className="findFood">
            <label>
              <Search size={20} />
              <input
                ref={searchBox}
                autoFocus={searchPage}
                id="localSearch"
                type="search"
                onKeyDown={(event) => {
                  if (event.key === "Escape" && searching) toggleSearch();
                }}
                value={query}
                onChange={(e) => search(e.target.value)}
                placeholder="Search food or shops"
                aria-label="Search food or shops"
              />
            </label>
            {!searchPage && (
              <button
                type="button"
                className="mobileSearch"
                ref={searchToggle}
                onClick={toggleSearch}
                aria-label={
                  searching || query ? "Close search" : "Search food or shops"
                }
                aria-expanded={Boolean(searching || query)}
                aria-controls="localSearch"
              >
                {searching || query ? <X size={20} /> : <Search size={20} />}
              </button>
            )}
            <button
              className={sort === "Newest" ? "" : "sorted"}
              onClick={() => open({ type: "sort" })}
              aria-label={"Sort results · " + sort}
            >
              <SlidersHorizontal size={19} />
              <span>{sort === "Newest" ? "Sort" : sort}</span>
            </button>
          </div>
          <div className="foodTabs">
            {tabs.map(([key, label]) => (
              <button
                key={key}
                onClick={() => filter(key)}
                aria-pressed={chip === key}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {remaining.length > 0 &&
          (board ? (
            <Nearby key={city}>{listingCards}</Nearby>
          ) : (
            <div className="bazaarList">{listingCards}</div>
          ))}
        {board && request && (
          <div className="community">
            <Ticket {...details(request)} controls={pages} />
          </div>
        )}
        {board && shops.length > 0 && (
          <div className="shopSection">
            <h2>Local shops</h2>
            <ShopRail shops={shops} person={person} show={show} />
          </div>
        )}
        {board && matches.length > 0 && <Impact data={data} me={me} />}
        {!matches.length && (
          <div className="quietMarket" role="status">
            <Bowl />
            <h2>
              {!ready ? "Setting the dastarkhan…" : "No matches just yet"}
            </h2>
            {ready && (
              <>
                <p>
                  {query || chip !== "All"
                    ? "Try another food, shop or filter."
                    : "There’s nothing available for pickup in " +
                      city +
                      " right now."}
                </p>
                <button
                  className="actionInk"
                  onClick={() => {
                    reset();
                    locate("All cities");
                  }}
                >
                  Show all cities <ArrowRight size={17} />
                </button>
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
