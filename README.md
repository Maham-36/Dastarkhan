# Dastarkhan

**A food rescue marketplace for Lahore, Pakistan.** Bakeries can sell surplus food at a discount or donate it to a nearby NGO. Buyers reserve food for pickup and pay the shop in cash.

[Open Dastarkhan](https://dastarkhan-lahore.vercel.app/) · [Try the demo](https://dastarkhan-lahore.vercel.app/demo/index.html)

## Try a rescue

Select **Try demo** on the live site, or run the demo locally. The demo uses fictional accounts and resets when you refresh. On Home, open **Demo** in the header to switch roles without signing in.

1. Choose **Seller · Baba Jee Bakers** under **View as**. Open **Home → NGO requests** and find Neki Pantry's request. It needs 100 rotis and already has pledges for 60.
2. Pledge five rotis. The remaining count drops from 40 to 35.
3. Switch to **NGO · Neki Pantry**. Open **Profile → Donations** and confirm receipt of the five rotis.

For a pickup, choose **Buyer** and open **Profile → Orders**. Find the pickup code for order `DK-1408`. Switch to the seller who prepared it, open the same order and choose **Confirm pickup**.

## Who uses Dastarkhan?

| Role | What they can do |
| --- | --- |
| Buyer | Find nearby deals, save shops, reserve food, chat about pickup and leave reviews. |
| Seller | Set prices, stock and pickup windows, confirm collections and pledge food. |
| NGO | Request food, track pledges from several shops and confirm deliveries. |
| Admin | Review applications, handle reports and publish announcements. |

The demo's role switcher is isolated from live accounts. In the live app, sellers and NGOs need approval. Only the project team can grant admin access.

## Run the demo locally

Use Node.js 22.12 or newer and npm. The demo requires no account, database or environment file.

```sh
git clone https://github.com/Maham-36/Dastarkhan.git
cd Dastarkhan
npm ci
npm run dev:demo
```

Open the local URL printed by Vite. Press Ctrl+C in the terminal to stop it.

| Command | Purpose |
| --- | --- |
| `npm test` | Check demo reservations, pickup codes and donations. |
| `npm run build:demo` | Build the isolated demo in `dist/`, even if live settings exist. |
| `npm run check:github` | Check the Git index for unexpected files and common credential patterns. |

## How it works

The interface uses React, JavaScript, CSS and Vite. Supabase provides authentication, PostgreSQL, file storage and real-time chat. The [database schema](supabase.sql) defines the tables and access policies. [Demo data](src/demo.js) runs in browser memory.

<details>
<summary>Set up your own live instance</summary>

1. Create a new Supabase project. Run [supabase.sql](supabase.sql) once in its SQL Editor. Skip this step for an existing installation.
2. Enable email sign-in and email confirmation. Configure the site URL and exact allowed redirect URLs for your deployment and local development.
3. Copy [.env.example](.env.example) to `.env.local`. Set `VITE_SUPABASE_URL` to your project URL and `VITE_SUPABASE_ANON_KEY` to your **publishable** key. Both values are visible to browsers. Keep privileged keys out of the frontend.
4. Run `npm run dev` and open the URL printed by Vite. Register a buyer using a confirmed Gmail address. For a new installation, the database owner must grant the first admin role to a verified team account in the private Supabase dashboard.
5. For Vercel, import the project root and set the two public values for Production. The included [configuration](vercel.json) installs dependencies, runs `npm run build` and serves `dist/`. The live build includes a separate demo at `/demo/index.html`. Leaving both values unset builds a demo-only site.

Keep the database access policies enabled and read [SECURITY.md](SECURITY.md) before accepting real registrations.

</details>

## Repository access

You can inspect the source, clone it or fork it on GitHub. Changes in a fork stay in that copy. Only maintainers with write access can change this repository. Viewing the code gives no access to the project's hosting dashboard, private files or user accounts.

## Demo photography

The demo uses illustrative photographs under the [Unsplash License](https://unsplash.com/license). The shops and offers are fictional.

- [Samosas by @rashpalsingh](https://unsplash.com/photos/a-metal-bowl-filled-with-lots-of-food-Q1q2BAObJpI)
- [Roti by @champsara](https://unsplash.com/photos/a-flatbread-cooking-on-a-hot-griddle-with-smoke-0_IyZ76n3H0)
- [Gulab jamun by @magictype](https://unsplash.com/photos/red-round-fruits-in-black-cooking-pan-uwu2ZLDmX8k)
- [Jalebi by @shoeibabhn](https://unsplash.com/photos/golden-jalebi-and-other-fried-sweets-arranged-on-a-plate-NsFJOFvAt2I)
- [Patties by @miatruong](https://unsplash.com/photos/a-black-plate-topped-with-pastries-on-top-of-a-table-5C0ev9m9lbo)
- [Sheermal by @yasinonus](https://unsplash.com/photos/stack-of-freshly-baked-flatbreads-with-golden-crust-D3_gzP0x7hg)
- [Mithai by @sadiaalam](https://unsplash.com/photos/assortment-of-colorful-indian-sweets-displayed-in-a-shop-3zgia9k593w)
- [Rusks by @imad8321](https://unsplash.com/photos/a-blue-plate-topped-with-slices-of-bread-next-to-a-glass-of-milk-FCSjeGmevuc)
- [Naan by @sweetyogajustine](https://unsplash.com/photos/a-pile-of-pita-bread-sitting-on-top-of-a-wooden-cutting-board--C93EET79kU)
