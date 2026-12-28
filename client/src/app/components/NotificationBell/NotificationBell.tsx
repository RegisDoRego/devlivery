"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { socket } from "@/app/lib/socket";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/app/lib/api";
import { formatDateTime } from "@/app/lib/format";
import type { AppNotification } from "@/types/types";
import styles from "./notificationBell.module.css";

// One state object: the list and the counter always change together
type NotificationState = {
  notifications: AppNotification[];
  unreadCount: number; // counted by the API, may include unread ones beyond the 20 loaded
};

export default function NotificationBell({
  className,
}: {
  className?: string;
}) {
  const [state, setState] = useState<NotificationState>({
    notifications: [],
    unreadCount: 0,
  });
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // 1. Load from the database on mount, and again whenever the socket (re)connects
  //    or another tab marks notifications as read
  useEffect(() => {
    let cancelled = false;
    const load = () => {
      getNotifications()
        .then((data) => {
          if (!cancelled) setState(data);
        })
        .catch((error) => console.error(error));
    };

    load();
    socket.on("connect", load);
    socket.on("notifications:updated", load);
    return () => {
      cancelled = true;
      socket.off("connect", load);
      socket.off("notifications:updated", load);
    };
  }, []);

  // 2. Live notifications (the toast component listens to the same event)
  useEffect(() => {
    const onNotification = (notification: AppNotification) => {
      setState((previous) => {
        // The initial load may already contain it
        if (previous.notifications.some((n) => n.id === notification.id))
          return previous;
        return {
          notifications: [notification, ...previous.notifications].slice(0, 20),
          unreadCount: previous.unreadCount + 1,
        };
      });
    };

    socket.on("notification", onNotification);
    return () => {
      socket.off("notification", onNotification);
    };
  }, []);

  // 3. Close the panel on a click outside or on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node))
        setIsOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  // Optimistic: update the UI now, the request follows
  const handleOpenNotification = (notification: AppNotification) => {
    setIsOpen(false);
    if (notification.readAt) return;

    const now = new Date().toISOString();
    setState((previous) => ({
      notifications: previous.notifications.map((n) =>
        n.id === notification.id ? { ...n, readAt: now } : n,
      ),
      unreadCount: Math.max(0, previous.unreadCount - 1),
    }));
    markNotificationRead(notification.id).catch((error) =>
      console.error(error),
    );
  };

  const handleMarkAllRead = () => {
    const now = new Date().toISOString();
    setState((previous) => ({
      notifications: previous.notifications.map((n) =>
        n.readAt ? n : { ...n, readAt: now },
      ),
      unreadCount: 0,
    }));
    markAllNotificationsRead().catch((error) => console.error(error));
  };

  const { notifications, unreadCount } = state;
  const label =
    unreadCount > 0
      ? `Notifications, ${unreadCount} non lue${unreadCount > 1 ? "s" : ""}`
      : "Notifications";

  return (
    <div
      ref={containerRef}
      className={`${styles.container} ${className ?? ""}`}
    >
      <button
        type="button"
        className={styles.bell}
        aria-label={label}
        aria-expanded={isOpen}
        aria-controls="notification-panel"
        onClick={() => setIsOpen((open) => !open)}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unreadCount > 0 && (
          <span className={styles.badge} aria-hidden="true">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className={styles.panel} id="notification-panel">
          <div className={styles.panelHeader}>
            <h2>Notifications</h2>
            {unreadCount > 0 && (
              <button type="button" onClick={handleMarkAllRead}>
                Tout marquer comme lu
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <p className={styles.empty}>Aucune notification pour le moment.</p>
          ) : (
            <ul className={styles.list}>
              {notifications.map((notification) => (
                <li key={notification.id}>
                  <Link
                    href={`/orders/${notification.orderId}`}
                    className={`${styles.item} ${notification.readAt ? "" : styles.unread}`}
                    onClick={() => handleOpenNotification(notification)}
                  >
                    {!notification.readAt && (
                      <span className={styles.srOnly}>Non lue : </span>
                    )}
                    <span>{notification.text}</span>
                    <time dateTime={notification.createdAt}>
                      {formatDateTime(notification.createdAt)}
                    </time>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
