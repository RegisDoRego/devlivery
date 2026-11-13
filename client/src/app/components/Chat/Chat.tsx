"use client";

import { useEffect, useState, type FormEvent } from "react";
import { socket } from "../../lib/socket";
import styles from "./chat.module.css";

type ChatMessage = {
  id: number;
  authorId: number;
  authorName: string;
  content: string;
  createdAt: string;
};

export default function Chat({
  orderId,
  readOnly = false,
}: {
  orderId: number;
  readOnly?: boolean;
}) {
  const [text, setText] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const joinOrder = () => socket.emit("order:join", orderId);
    const onHistory = (history: ChatMessage[]) => {
      setErrorMessage("");
      setMessages(history);
    };
    const onNewMessage = (message: ChatMessage) =>
      setMessages((previous) => [...previous, message]);
    const onError = (reason: string) => setErrorMessage(reason);
    const onConnectError = () => setErrorMessage("Connexion refusée");

    socket.on("connect", joinOrder); // also re-joins after a reconnection
    socket.on("message:history", onHistory);
    socket.on("message:new", onNewMessage);
    socket.on("message:error", onError);
    socket.on("connect_error", onConnectError);

    if (socket.connected) {
      joinOrder(); // "connect" has already fired, it won't fire again
    } else {
      socket.connect();
    }

    return () => {
      socket.emit("order:leave", orderId);
      socket.off("connect", joinOrder);
      socket.off("message:history", onHistory);
      socket.off("message:new", onNewMessage);
      socket.off("message:error", onError);
      socket.off("connect_error", onConnectError);
    };
  }, [orderId]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (readOnly || text.trim() === "") return;

    socket.emit("message:send", { orderId, content: text });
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

      {readOnly ? (
        <p>Commande clôturée : vous pouvez consulter les échanges.</p>
      ) : (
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
      )}
    </section>
  );
}
