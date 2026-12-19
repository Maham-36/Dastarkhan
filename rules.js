import c from "./src/config/appConfig.js";
console.log(
  "update public.rules set discount=" +
    c.discount +
    ", misses=" +
    c.noShows +
    ";",
);
