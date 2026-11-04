"use client";

import { useEffect } from "react";
import { io } from "socket.io-client";

export default function ChatTestPage() {
  useEffect(() => {
    const socket = io(
      process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001",
      { withCredentials: true },
    );

    socket.on("connect", () => {
      console.log("Connecté au serveur, mon id :", socket.id);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  return <h1>Test du chat</h1>;
}
