"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { io, type Socket } from "socket.io-client";
import styles from "./chat.module.css";

type ChatMessage = {
  id: number;
  authorId: number;
  authorName: string;
  content: string;
  createdAt: string;
};

export default function Chat({ orderId }: { orderId: number }) {
  const socketRef = useRef<Socket | null>(null);
  const [text, setText] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const socket = io(
      process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001",
      { withCredentials: true },
    );
    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("order:join", orderId);
    });

    socket.on("message:history", (history: ChatMessage[]) => {
      setErrorMessage("");
      setMessages(history);
    });

    socket.on("message:new", (message: ChatMessage) => {
      setMessages((previous) => [...previous, message]);
    });

    socket.on("message:error", (reason: string) => {
      setErrorMessage(reason);
    });

    socket.on("connect_error", () => {
      setErrorMessage("Connexion refusée");
    });

    return () => {
      socket.disconnect();
    };
  }, [orderId]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (text.trim() === "") return;

    socketRef.current?.emit("message:send", { orderId, content: text });
    setText("");
  };

  return (
    <section className={styles.chat}>
      <h2 className={styles.title}>Messages</h2>
      <p className={styles.rule}>Les échanges se font uniquement ici.</p>

      {errorMessage && (
        <p role="alert" className={styles.error}>
          {errorMessage}
        </p>
      )}

      <ul className={styles.messages}>
        {messages.length === 0 && !errorMessage && (
          <li className={styles.empty}>Aucun message pour l’instant.</li>
        )}
        {messages.map((message) => (
          <li key={message.id} className={styles.message}>
            <div className={styles.meta}>
              <span className={styles.author}>{message.authorName}</span>
              <time className={styles.time} dateTime={message.createdAt}>
                {new Date(message.createdAt).toLocaleString("fr-FR", {
                  day: "2-digit",
                  month: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </time>
            </div>
            {message.content}
          </li>
        ))}
      </ul>

      <form onSubmit={handleSubmit} className={styles.form}>
        <input
          className={styles.input}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Votre message"
          aria-label="Votre message"
        />
        <button type="submit" className={styles.send}>
          Envoyer
        </button>
      </form>
    </section>
  );
}
