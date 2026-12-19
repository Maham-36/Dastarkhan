import React, { useState } from "react";
import { db, upload, check } from "./client";
import config from "./config/appConfig";
import terms from "./config/terms";

export function Field({ label, name, type = "text", ...props }) {
  return (
    <label>
      {label}
      <input name={name} type={type} required {...props} />
    </label>
  );
}
export function Guard({ me, roles, children, login }) {
  return roles.includes(me?.role) ? children : login;
}

function Details({ role, set, user }) {
  const meta = user?.user_metadata;
  return (
    <>
      <label>
        Account type
        <select name="role" value={role} onChange={(e) => set(e.target.value)}>
          {["Buyer", "Seller", "NGO"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <Field
        name="name"
        label={role === "Buyer" ? "Full name" : "Organization name"}
        maxLength={100}
        defaultValue={meta?.display_name || ""}
      />
      <Field
        name="city"
        label="City"
        maxLength={100}
        autoComplete="address-level2"
        defaultValue={meta?.city || config.city}
      />
      {role !== "Buyer" &&
        (user ? (
          <>
            <Field
              name="address"
              label="Address"
              autoComplete="street-address"
            />
            <Field
              name="contact"
              label="Contact number"
              type="tel"
              autoComplete="tel"
            />
            <Field
              name="proof"
              label="Verification proof · PDF, PNG or JPEG up to 5 MB"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
            />
            <small>
              The team will review your proof before you can publish.
            </small>
          </>
        ) : (
          <small>
            After confirming your email, add your address, contact number and a
            proof document for verification.
          </small>
        ))}
    </>
  );
}
export default function Auth({ session, run, refresh }) {
  const [signup, toggle] = useState(false);
  const [role, set] = useState(() =>
    ["Seller", "NGO"].includes(session?.user.user_metadata?.account_type)
      ? session.user.user_metadata.account_type
      : "Buyer",
  );
  const [note, say] = useState("");
  const [email, setEmail] = useState("");
  const [resend, offer] = useState(false);
  const normalize = () =>
    email.includes("@")
      ? email.trim().toLowerCase()
      : email.trim().toLowerCase() + "@gmail.com";
  const emailRedirectTo = window.location.origin + "/";
  function submit(e) {
    e.preventDefault();
    const p = Object.fromEntries(new FormData(e.target));
    run(async () => {
      say("");
      if (session) {
        if (role !== "Buyer") p.proof = await upload(p.proof, true);
        await check(
          db.rpc("act", {
            op: "join",
            p: { ...p, role, name: p.name.trim(), city: p.city.trim() },
          }),
        );
        await refresh();
        location.hash = "Profile";
        return;
      }
      const address = normalize();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address))
        throw Error("Enter a valid email or Gmail username.");
      if (signup && role === "Buyer" && !address.endsWith("@gmail.com"))
        throw Error("Use a Gmail address for a buyer account.");
      const credentials = { email: address, password: p.password };
      if (signup) {
        const result = await check(
          db.auth.signUp({
            ...credentials,
            options: {
              emailRedirectTo,
              data: {
                display_name: p.name.trim(),
                account_type: role,
                city: p.city.trim(),
              },
            },
          }),
        );
        if (!result.session) {
          say(
            "Check your inbox and spam folder. Open the confirmation link, then return here and sign in to finish your profile.",
          );
          toggle(false);
          offer(true);
        }
      } else {
        const { error } = await db.auth.signInWithPassword(credentials);
        if (error) {
          if (error.code === "email_not_confirmed") offer(true);
          throw error;
        }
      }
    });
  }
  return (
    <section className="auth">
      <h2>
        {session
          ? "Finish your profile"
          : signup
            ? "Create an account"
            : "Sign in"}
      </h2>
      {session ? (
        <p>{session.user.email}</p>
      ) : (
        <p>Buy surplus food, share bakery stock or request a donation.</p>
      )}
      {note && <p role="status">{note}</p>}
      <form
        onSubmit={submit}
        key={session ? "profile" : signup ? "signup" : "login"}
      >
        {(session || signup) && (
          <Details {...{ role, set, user: session?.user }} />
        )}
        {!session && (
          <>
            <Field
              name="email"
              label={
                signup && role === "Buyer"
                  ? "Gmail username or address"
                  : "Gmail username or email"
              }
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
            />
            <Field
              name="password"
              type="password"
              autoComplete={signup ? "new-password" : "current-password"}
              label={
                signup
                  ? "Password · 10+ characters with uppercase, lowercase and a number"
                  : "Password"
              }
              pattern={
                signup ? "(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{10,}" : undefined
              }
            />
          </>
        )}
        <button className="primary">
          {session ? "Save profile" : signup ? "Sign up" : "Sign in"}
        </button>
      </form>
      {!session && !signup && resend && (
        <p>
          <button
            onClick={() =>
              run(async () => {
                if (!email.trim())
                  throw Error("Enter the email you registered with.");
                await check(
                  db.auth.resend({
                    type: "signup",
                    email: normalize(),
                    options: { emailRedirectTo },
                  }),
                );
                say("Check your email for the new confirmation link.");
              })
            }
          >
            Resend confirmation email
          </button>
        </p>
      )}
      <button
        onClick={() =>
          session
            ? run(() => check(db.auth.signOut()))
            : (toggle(!signup), say(""))
        }
      >
        {session
          ? "Sign out"
          : signup
            ? "Already registered? Sign in"
            : "Create account"}
      </button>
      <details>
        <summary>Terms of service</summary>
        {terms}
      </details>
    </section>
  );
}
