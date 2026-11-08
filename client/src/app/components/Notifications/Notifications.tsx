"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { getAuthenticatedUser } from "@/app/lib/auth";
import { socket } from "@/app/lib/socket";
import styles from "./notifications.module.css";

// Not named "Notification": that name is the browser's Notification API type
type AppNotification = {
  type: "message:new" | "order:status" | "order:proposal";
  orderId: number;
  text: string;
  createdAt: string; // a Date on the API side, a string once sent as JSON
};

type Toast = AppNotification & { key: number };

export default function Notifications() {
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Same as Header: re-check the session on each page change, which also covers login
  useEffect(() => {
    pathnameRef.current = pathname;
    if (socket.active) return; // already connected or reconnecting
    getAuthenticatedUser()
      .then(() => socket.connect())
      .catch(() => {}); // not logged in: no socket
  }, [pathname]);

  useEffect(() => {
    const onNotification = (notification: AppNotification) => {
      // Already reading this order's chat: no toast needed
      if (
        notification.type === "message:new" &&
        pathnameRef.current === `/orders/${notification.orderId}`
      )
        return;

      const key = Date.now() + Math.random();
      setToasts((previous) => [{ ...notification, key }, ...previous]);
      setTimeout(() => {
        setToasts((previous) => previous.filter((toast) => toast.key !== key));
      }, 6000);
    };

    socket.on("notification", onNotification);
    return () => {
      socket.off("notification", onNotification);
    };
  }, []);

  return (
    // Always rendered, so screen readers announce toasts added later
    <ul className={styles.toasts} aria-live="polite">
      {toasts.map((toast) => (
        <li key={toast.key} className={styles.toast}>
          <Link href={`/orders/${toast.orderId}`}>{toast.text}</Link>
        </li>
      ))}
    </ul>
  );
}
