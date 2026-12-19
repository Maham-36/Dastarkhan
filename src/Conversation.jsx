import React, { useState, useEffect, useRef } from "react";
import { db, check } from "./client";

export default function Conversation({
  room,
  uid,
  history,
  report,
  stamp,
  send,
  fail,
}) {
  const [messages, display] = useState([]);
  const [more, hasMore] = useState(false);
  const [loading, wait] = useState(!!db);
  const last = useRef();
  const complete = useRef(false);
  const [limit, expand] = useState(40);
  useEffect(() => {
    if (!db) return;
    let active = true,
      epoch = 0;
    async function load() {
      const request = ++epoch;
      try {
        const rows = await check(
          db
            .from("messages")
            .select("*")
            .eq("chat", room)
            .order("created", { ascending: false })
            .order("id", { ascending: false })
            .limit(limit + 1),
        );
        if (active && request === epoch) {
          hasMore(rows.length > limit);
          display(rows.slice(0, limit).reverse());
          wait(false);
        }
      } catch (e) {
        if (active) {
          wait(false);
          fail(e.message);
        }
      }
    }
    const channel = db
      .channel("chat-" + room + "-" + limit)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "messages",
          filter: "chat=eq." + room,
        },
        load,
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") load();
      });
    load();
    complete.current = load;
    const poll = setInterval(() => {
      if (!document.hidden) load();
    }, 30000);
    return () => {
      active = false;
      clearInterval(poll);
      db.removeChannel(channel);
    };
  }, [room, limit]);
  const rows = db ? messages : history.filter((m) => m.chat === room);
  const tail = rows.at(-1)?.id;
  useEffect(() => {
    if (tail) last.current?.scrollIntoView({ block: "nearest" });
  }, [tail]);
  return (
    <>
      {loading ? (
        <p>Loading messages…</p>
      ) : rows.length === 0 ? (
        <p>Start the conversation here.</p>
      ) : null}
      {more && (
        <button onClick={() => expand(limit + 40)}>Earlier messages</button>
      )}
      <div className="thread" aria-live="polite">
        {rows.map((m) => (
          <div
            className={m.owner === uid ? "mine bubble" : "bubble"}
            key={m.id}
          >
            <p>{m.body}</p>
            <div className="line">
              <small>{stamp(m.created)}</small>
              {report("messages", m.id)}
            </div>
          </div>
        ))}
        <div ref={last} />
      </div>
      <form
        onSubmit={send(async (v) => {
          if (db) {
            await check(
              db.rpc("act", {
                op: "message",
                p: { id: room, body: v.body.trim() },
              }),
            );
            if (complete.current) await complete.current();
          }
        })}
        className="compose"
      >
        <input
          name="body"
          maxLength="2000"
          required
          placeholder="Write a message"
          aria-label="Message"
          autoComplete="off"
        />
        <button className="primary">Send</button>
      </form>
    </>
  );
}
