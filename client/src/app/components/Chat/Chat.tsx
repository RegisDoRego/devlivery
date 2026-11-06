"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { io, type Socket } from "socket.io-client";

type ChatMessage = {
  id: number;
  authorId: number;
  authorName: string;
  content: string;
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
    <section>
      <h2>Messages</h2>

      {errorMessage && <p role="alert">{errorMessage}</p>}

      <ul>
        {messages.map((message) => (
          <li key={message.id}>
            {message.authorName} : {message.content}
          </li>
        ))}
      </ul>

      <form onSubmit={handleSubmit}>
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Votre message"
        />
        <button type="submit">Envoyer</button>
      </form>
    </section>
  );
}
