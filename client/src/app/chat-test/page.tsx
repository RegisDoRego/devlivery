"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { io, type Socket } from "socket.io-client";

export default function ChatTestPage() {
  const socketRef = useRef<Socket | null>(null);
  const [text, setText] = useState("");
  const [messages, setMessages] = useState<string[]>([]);
  const [orderId, setOrderId] = useState(12);

  useEffect(() => {
    const socket = io(
      process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001",
      { withCredentials: true },
    );
    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("Connecté au serveur, mon id :", socket.id);
      socket.emit("order:join", orderId);
    });

    socket.on("message:new", (content: string) => {
      setMessages((previous) => [...previous, content]);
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
    <main>
      <h1>Test du chat</h1>

      <ul>
        {messages.map((message, index) => (
          <li key={index}>{message}</li>
        ))}
      </ul>

      <form onSubmit={handleSubmit}>
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Votre message"
        />
        <p>Commande actuelle : {orderId}</p>
        <button
          type="button"
          onClick={() => {
            setOrderId(12);
            setMessages([]);
          }}
        >
          Commande 12
        </button>
        <button
          type="button"
          onClick={() => {
            setOrderId(47);
            setMessages([]);
          }}
        >
          Commande 47
        </button>
      </form>
    </main>
  );
}
