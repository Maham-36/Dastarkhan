export const tables =
  "profiles listings ngo_requests reviews announcements orders codes sellers ngos favorites notifications request_fulfillments chats messages penalties reports".split(
    " ",
  );
export const empty = () => Object.fromEntries(tables.map((t) => [t, []]));
export function sample() {
  let data = empty(),
    time = (h) => new Date(Date.now() + h * 36e5).toISOString();
  // Distances, weights and ratings belong only to the fictional market.
  const market = [
    {
      shop: "Baba Jee Bakers",
      area: "Gulberg III",
      km: 1.2,
      rating: 4.8,
      title: "Aloo Samosay",
      unit: "6 pieces",
      price: 180,
      original: 300,
      qty: 4,
      photo: 20,
      minutes: 108,
      hot: true,
      grams: 600,
      allergens: "Wheat",
    },
    {
      shop: "Neki Pantry",
      area: "Model Town",
      km: 4.3,
      title: "Tandoori Rotis",
      qty: 40,
      total: 100,
      photo: 21,
      minutes: 172,
    },
    {
      shop: "Cheema Sweets",
      area: "Liberty Market",
      km: 0.8,
      rating: 4.9,
      title: "Gulab Jamun",
      unit: "600 g box",
      price: 385,
      original: 700,
      qty: 3,
      photo: 22,
      minutes: 97,
      grams: 600,
      allergens: "Wheat, milk, pistachios",
    },
    {
      shop: "Gawalmandi Naan House",
      area: "Gawalmandi",
      km: 6.7,
      rating: 4.6,
      title: "Roghni Naan",
      unit: "Pack of 4",
      price: 140,
      original: 200,
      qty: 8,
      photo: 28,
      minutes: 71,
      hot: true,
      grams: 520,
      allergens: "Wheat, milk, sesame",
    },
    {
      shop: "Liberty Bake Shop",
      area: "DHA Phase 5",
      km: 6.1,
      rating: 4.7,
      title: "Chicken Patties",
      unit: "Pack of 2",
      price: 195,
      original: 300,
      qty: 5,
      photo: 24,
      minutes: 134,
      grams: 220,
      allergens: "Wheat, milk, eggs",
    },
    {
      shop: "Umeed Kitchen",
      area: "Johar Town",
      km: 8.3,
      title: "Fresh Naan",
      qty: 75,
      total: 75,
      photo: 28,
      minutes: 242,
    },
    {
      shop: "Rafiq Jalebi",
      area: "Ichhra",
      km: 3.1,
      rating: 4.9,
      title: "Garam Jalebi",
      featured: true,
      description:
        "The last batch from Rafiq’s karahi, still warm and sticky with syrup.",
      unit: "250 g",
      price: 95,
      original: 190,
      qty: 7,
      photo: 29,
      minutes: 49,
      hot: true,
      grams: 250,
      allergens: "Wheat, milk",
    },
    {
      shop: "Shahi Mithai",
      area: "Anarkali",
      km: 5.4,
      rating: 4.5,
      title: "Pista Barfi",
      unit: "250 g box",
      price: 340,
      original: 500,
      qty: 2,
      photo: 26,
      minutes: 224,
      grams: 250,
      allergens: "Milk, pistachios",
    },
    {
      shop: "Sahara Kitchen",
      area: "Iqbal Town",
      km: 5.8,
      title: "Sheermal",
      qty: 30,
      total: 30,
      photo: 25,
      minutes: 288,
    },
    {
      shop: "Clifton Bakery",
      area: "Clifton",
      city: "Karachi",
      km: 2.6,
      rating: 4.6,
      title: "Cake Rusk",
      unit: "300 g",
      price: 240,
      original: 400,
      qty: 12,
      photo: 27,
      minutes: 174,
      grams: 300,
      allergens: "Milk, wheat, eggs",
    },
    {
      shop: "Rehmat Bakers",
      area: "Garden Town",
      km: 3.6,
      rating: 4.7,
      title: "Cake Rusk",
      unit: "300 g",
      price: 270,
      original: 360,
      qty: 11,
      photo: 27,
      minutes: 191,
      startsIn: 20,
      grams: 300,
      allergens: "Wheat, milk, eggs",
    },
    {
      shop: "Taj Sheermal",
      area: "Mozang",
      km: 4.8,
      rating: 4.8,
      title: "Zafrani Sheermal",
      unit: "Pack of 3",
      price: 225,
      original: 375,
      qty: 6,
      photo: 25,
      minutes: 146,
      grams: 390,
      allergens: "Wheat, milk, sesame",
    },
    // More offers from the same Lahore bakeries, with no extra shop profiles.
    {
      seller: 4,
      title: "Blueberry Muffins",
      unit: "4 minis",
      price: 325,
      original: 500,
      qty: 3,
      photo: 10,
      minutes: 116,
      grams: 180,
      allergens: "Wheat, milk, eggs",
    },
    {
      seller: 0,
      title: "Chocolate Chip Cookies",
      unit: "Pack of 6",
      price: 245,
      original: 350,
      qty: 7,
      photo: 7,
      minutes: 158,
      grams: 210,
      allergens: "Wheat, milk, eggs, soy",
    },
    {
      seller: 10,
      title: "Chocolate Cupcakes",
      unit: "4 minis",
      price: 360,
      original: 600,
      qty: 2,
      photo: 5,
      startsIn: 20,
      minutes: 195,
      grams: 200,
      allergens: "Wheat, milk, eggs, soy",
    },
  ];
  market.forEach(
    (
      {
        seller,
        shop,
        area,
        city = "Lahore",
        photo,
        minutes,
        startsIn = -30,
        ...food
      },
      i,
    ) => {
      const id = "p" + (seller ?? i),
        ngo = !!food.total;
      if (seller === undefined) {
        data.profiles.push({
          id,
          name: shop,
          role: ngo ? "NGO" : "Seller",
          status: "Verified",
          city,
          alerts: true,
        });
        data[ngo ? "ngos" : "sellers"].push({ id, address: area });
      } else {
        food.km = market[seller].km;
        food.rating = market[seller].rating;
      }
      data[ngo ? "ngo_requests" : "listings"].push({
        ...food,
        id: "i" + i,
        owner: id,
        photos: ["/" + photo + ".webp"],
        urgent: ngo,
        starts: time(startsIn / 60),
        deadline: time(minutes / 60),
        made: time(-6).slice(0, 10),
        expiry: time(30).slice(0, 10),
        created: time(-i),
      });
    },
  );
  data.profiles.push(
    {
      id: "me",
      name: "Ayesha Khan",
      role: "Buyer",
      city: "Lahore",
      alerts: true,
      status: "Active",
    },
    {
      id: "team",
      name: "Team",
      role: "Admin",
      status: "Active",
      city: "Lahore",
    },
  );
  data.announcements.push({
    body: "Welcome to Dastarkhan. Reserve surplus food for cash pickup or help an NGO with a donation.",
    created: time(0),
  });
  // Fictional examples only. Nothing in this module connects to Supabase.
  data.profiles.push({
    id: "pending",
    name: "Karim Bakers",
    city: "Lahore",
    role: "Seller",
    status: "Pending",
  });
  data.sellers.push({
    id: "pending",
    address: "Garden Town, Lahore",
    contact: "Demo applicant",
  });
  data.favorites.push(
    { owner: "me", seller: "p0" },
    { owner: "me", seller: "p2" },
  );
  for (const [i, body] of [
    [0, "Baba Jee Bakers just posted aloo samosay in Gulberg III."],
    [2, "Gulab jamun are ready for pickup at Cheema Sweets."],
  ]) {
    data.notifications.push({
      id: "alert-" + i,
      body,
      owner: "me",
      item: "i" + i,
      created: time(-0.5 - i),
    });
  }
  for (const [id, i, status, h] of [
    ["DK-1408", 0, "Ready", -0.5],
    ["DK-1364", 2, "Collected", -24],
    ["DK-1352", 0, "Collected", -49],
  ]) {
    const l = data.listings.find((x) => x.id === "i" + i);
    data.orders.push({
      id,
      item: l.id,
      buyer: "me",
      seller: l.owner,
      title: l.title,
      price: l.price,
      status,
      deadline: status === "Ready" ? l.deadline : time(h + 2),
      created: time(h),
    });
    data.chats.push({ id, a: "me", b: l.owner, topic: l.title });
  }
  data.codes.push({ id: "DK-1408", buyer: "me", code: "382159" });
  data.reviews.push(
    {
      id: "rv1",
      owner: "me",
      target: "p0",
      item: "DK-1352",
      rating: 5,
      body: "The samosay were still crisp and the pickup took a minute.",
    },
    {
      id: "rv2",
      owner: "p0",
      target: "me",
      item: "DK-1352",
      rating: 5,
      body: "Arrived on time with a reusable bag.",
    },
    {
      id: "rv3",
      owner: "me",
      target: "p2",
      item: "DK-1364",
      rating: 4,
      body: "The jamun were soft and fresh. Ask for the pickup counter near the entrance.",
    },
  );
  const need = data.ngo_requests[0];
  for (const [id, seller, qty, status] of [
    ["GIFT-21", "p0", 35, "Pledged"],
    ["GIFT-18", "p3", 25, "Received"],
  ]) {
    data.request_fulfillments.push({
      id,
      item: need.id,
      seller,
      ngo: need.owner,
      qty,
      status,
      created: time(-1),
    });
    data.chats.push({ id, a: seller, b: need.owner, topic: need.title });
  }
  for (const [chat, owner, body, h] of [
    ["DK-1408", "me", "Can I collect my samosay from the main counter?", -0.45],
    [
      "DK-1408",
      "p0",
      "Yes, your bag is ready. Please show your pickup code when you arrive.",
      -0.25,
    ],
    [
      "GIFT-21",
      "p1",
      "Thank you for pledging 35 rotis. Are they packed for pickup?",
      -0.9,
    ],
    [
      "GIFT-21",
      "p0",
      "Yes, we have them ready in three boxes by the side entrance.",
      -0.7,
    ],
    ["GIFT-18", "p1", "All 25 rotis received. Thank you!", -0.3],
    ["DK-1364", "p2", "Thanks for collecting your gulab jamun!", -23.5],
    ["DK-1352", "me", "Thanks for saving my bag.", -48.5],
  ])
    data.messages.push({
      id: "msg" + data.messages.length,
      chat,
      owner,
      body,
      created: time(h),
    });
  data.reports.push({
    id: "report-1",
    kind: "listings",
    item: "i4",
    owner: "me",
    body: "Please check the allergens on the chicken patties.",
    resolved: false,
    created: time(-1),
  });
  data.announcements.push(
    {
      id: "news1",
      body: "Neki Pantry has received pledges for 60 rotis. Local bakeries can still help cover the remaining 40.",
      created: time(-0.5),
    },
    {
      id: "news2",
      body: "Bring a reusable bag to pickups this week. Check the allergen list before reserving a box.",
      created: time(-26),
    },
  );

  return data;
}
export function simulate(data, me, op, p) {
  let d = structuredClone(data),
    id = crypto.randomUUID(),
    u = me.id,
    created = new Date().toISOString(),
    row = { ...p, id, owner: u, created },
    l = [...d.listings, ...d.ngo_requests].find((t) => t.id === p.id),
    profile = d.profiles.find((t) => t.id === p.id),
    order = d.orders.find((t) => t.id === p.id);
  switch (op) {
    case "favorite":
      if (d.favorites.some((f) => f.seller === p.id))
        d.favorites = d.favorites.filter((f) => f.seller !== p.id);
      else d.favorites.push({ owner: u, seller: p.id });
      break;
    case "listing":
      if (l) Object.assign(l, p);
      else {
        d.listings.push(row);
        d.notifications.unshift({
          ...row,
          owner: "me",
          body: me.name + " posted " + p.title,
          item: id,
        });
      }
      break;
    case "pause":
      l.paused = !l.paused;
      break;
    case "delete":
      l.removed = true;
      break;
    case "request":
      d.ngo_requests.push({ ...row, total: p.qty });
      break;
    case "reserve":
    case "pledge": {
      let buy = op === "reserve",
        qty = buy ? 1 : p.qty;
      if (
        !Number.isInteger(qty) ||
        qty < 1 ||
        l.qty < qty ||
        Date.parse(l.deadline) <= Date.now() ||
        me.blocked
      )
        throw Error("Unavailable");
      l.qty -= qty;
      d[buy ? "orders" : "request_fulfillments"].unshift({
        ...row,
        item: l.id,
        seller: buy ? l.owner : u,
        buyer: buy ? u : null,
        ngo: buy ? null : l.owner,
        status: buy ? "Reserved" : "Pledged",
        title: l.title,
        price: l.price,
        deadline: l.deadline,
      });
      d.chats.push({ id, a: u, b: l.owner, topic: l.title });
      if (buy)
        d.codes.push({
          id,
          buyer: u,
          code: String(Math.floor(100000 + Math.random() * 900000)),
        });
      break;
    }
    case "Ready":
    case "Cancelled":
    case "No-show":
    case "Collected":
      if (
        op === "Collected" &&
        d.codes.find((c) => c.id === p.id).code !== p.code
      )
        throw Error("Incorrect code");
      if (op === "Cancelled") d.listings.find((x) => x.id === order.item).qty++;
      order.status = op;
      break;
    case "receive":
      d.request_fulfillments.find((x) => x.id === p.id).status = "Received";
      break;
    case "settings":
      Object.assign(
        d.profiles.find((x) => x.id === u),
        p,
      );
      break;
    case "message":
      d.messages.push({ ...row, chat: p.id });
      break;
    case "review":
      d.reviews.push({
        ...row,
        item: p.id,
        rating: Number(p.rating),
        target: order.seller === u ? order.buyer : order.seller,
      });
      break;
    case "report":
      d.reports.push({ ...row, item: p.id });
      break;
    case "resolve":
    case "remove": {
      let r = d.reports.find((x) => x.id === p.id);
      r.resolved = true;
      if (op === "remove") {
        const target = d[r.kind].find((x) => x.id === r.item);
        if (r.kind === "listings" || r.kind === "ngo_requests") {
          if (target) target.removed = true;
        } else d[r.kind] = d[r.kind].filter((x) => x.id !== r.item);
      }
      break;
    }
    case "announce":
      d.announcements.unshift(row);
      break;
    case "warning":
      if (d.penalties.some((x) => x.owner === p.id && x.active))
        profile.status = "Suspended";
      d.penalties.push({
        ...row,
        owner: p.id,
        body: "Expired food",
        active: true,
      });
      break;
    case "restore":
      profile.blocked = false;
      if (profile.status === "Suspended") profile.status = "Verified";
      d.penalties
        .filter((x) => x.owner === p.id)
        .forEach((x) => (x.active = false));
      break;
    case "Verified":
    case "Rejected":
      profile.status = op;
      break;
    default:
      throw Error("Unknown action.");
  }
  return d;
}
