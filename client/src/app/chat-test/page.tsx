"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { io, type Socket } from "socket.io-client";

export default function ChatTestPage() {
  const socketRef = useRef<Socket | null>(null);
  const [text, setText] = useState("");
  const [messages, setMessages] = useState<string[]>([]);

  useEffect(() => {
    const socket = io(
      process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001",
      { withCredentials: true },
    );
    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("Connecté au serveur, mon id :", socket.id);
    });

    socket.on("message:new", (content: string) => {
      setMessages((previous) => [...previous, content]);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (text.trim() === "") return;

    socketRef.current?.emit("message:send", text);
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
        <button type="submit">Envoyer</button>
      </form>
    </main>
  );
}
