import { createClient } from "@supabase/supabase-js";
import foodPlaceholder from "./dastarkhan-seal.svg";
// Public settings are validated in vite.config.js. Demo builds receive two empty strings.
const url = __PUBLIC_PROJECT__,
  key = __PUBLIC_KEY__;
export const demoPath = import.meta.env.DEV ? "?demo=1" : "./demo/index.html";
export const nestedDemo =
  __SHOWCASE__ ||
  (import.meta.env.DEV &&
    new URLSearchParams(location.search).get("demo") === "1");
export const db = !nestedDemo && url && key ? createClient(url, key) : null;

export async function check(task) {
  const { data, error } = await task;
  if (error) throw error;
  return data;
}

export function photoUrl(path) {
  if (!path) return foodPlaceholder;
  if (/^\/\d+\.webp$/.test(path)) return "." + path;
  if (!db) return path;
  return db.storage.from("food").getPublicUrl(path).data.publicUrl;
}

async function compress(file) {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 960 / img.width, 960 / img.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const context = canvas.getContext("2d");
  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(img, 0, 0, canvas.width, canvas.height);
  img.close();
  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.8),
  );
  if (!blob)
    throw Error("Choose another photo. This file could not be compressed.");
  return blob;
}

export async function upload(file, proof = false) {
  if (proof && file.size > 5242880)
    throw Error("Choose a proof document of up to 5 MB.");
  const { session } = await check(db.auth.getSession());
  if (!session) throw Error("Sign in again to upload this file.");
  const path = session.user.id + "/" + crypto.randomUUID();
  const bucket = db.storage.from(proof ? "proofs" : "food");
  await check(bucket.upload(path, proof ? file : await compress(file)));
  return path;
}
