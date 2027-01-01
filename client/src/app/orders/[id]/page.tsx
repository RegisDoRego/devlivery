"use client";
import style from "./view.module.css";
import { Suspense, useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Chat from "../../components/Chat/Chat";
import {
  AppNotification,
  AuthenticatedUser,
  Orders,
  Proposal,
} from "@/types/types";
import {
  completeOrder,
  validateOrder,
  cancelOrder,
  createCheckout,
  declineProposal,
  getOrderById,
  getOrderProposals,
  proposeOnOrder,
  withdrawProposal,
  markOrderNotificationsRead,
} from "@/app/lib/api";
import { getAuthenticatedUser } from "@/app/lib/auth";
import { socket } from "@/app/lib/socket";
import { formatPrice } from "@/app/lib/format";
import ConfirmCountdown from "../../components/ConfirmCountdown/ConfirmCountdown";

// Libellé de l'étape selon le statut de la commande
const STEPS = {
  searching: "Étape 1 sur 4 · À la recherche d'un développeur",
  in_progress: "Étape 2 sur 4 · En cours",
  awaiting_validation: "Étape 3 sur 4 · Terminée, à valider",
  closed: "Étape 4 sur 4 · Clôturée",
  cancelled: "Commande annulée",
};

export default function ViewOrder() {
  return (
    <Suspense fallback={null}>
      <OrderContent />
    </Suspense>
  );
}

function OrderContent() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const [order, setOrder] = useState<Orders | null>(null);
  const [error, setError] = useState("");
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [proposalStatus, setProposalStatus] = useState<
    "idle" | "sent" | "error"
  >("idle");
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [answeringId, setAnsweringId] = useState<number | null>(null);
  const [answerError, setAnswerError] = useState("");
  const [isProposing, setIsProposing] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [actionError, setActionError] = useState("");
  const [availabilityMessage, setAvailabilityMessage] = useState("");

  useEffect(() => {
    // Une seule fonction recharge la commande et, si autorisé, ses candidatures.
    async function loadOrder() {
      try {
        const response = await getOrderById(Number(id));
        setOrder(response);
        setError("");
        if (response.canCancel) {
          setProposals(await getOrderProposals(Number(id)));
        } else {
          setProposals([]);
        }
      } catch {
        setError("Impossible de charger la commande ou accès non autorisé");
      }
    }
    function onOrderUpdated(event: { orderId: number }) {
      if (event.orderId === Number(id)) loadOrder();
    }
    socket.on("order:updated", onOrderUpdated);
    // Un développeur qui consulte une commande publique doit aussi la voir disparaître.
    socket.on("orders:open-updated", onOrderUpdated);
    socket.on("developer:updated", loadOrder);
    // Lire la notification de fin de travail raccourcit le délai de validation
    socket.on("notifications:updated", loadOrder);
    socket.on("connect", loadOrder);
    window.addEventListener("focus", loadOrder);
    loadOrder();
    return () => {
      socket.off("order:updated", onOrderUpdated);
      socket.off("orders:open-updated", onOrderUpdated);
      socket.off("developer:updated", loadOrder);
      socket.off("notifications:updated", loadOrder);
      socket.off("connect", loadOrder);
      window.removeEventListener("focus", loadOrder);
    };
  }, [id]);

  useEffect(() => {
    function loadUser() {
      getAuthenticatedUser()
        .then((user) => {
          setUser(user);
          setAvailabilityMessage("");
        })
        .catch(() => setUser(null));
    }
    socket.on("developer:updated", loadUser);
    socket.on("connect", loadUser);
    loadUser();
    return () => {
      socket.off("developer:updated", loadUser);
      socket.off("connect", loadUser);
    };
  }, []);

  const isOrderLoaded = order !== null;
  useEffect(() => {
    const orderId = Number(id);
    if (!isOrderLoaded || !Number.isInteger(orderId)) return;

    const markRead = () => {
      // A tab in the background is not being read: wait until it is shown
      if (document.visibilityState !== "visible") return;
      markOrderNotificationsRead(orderId).catch((error) =>
        console.error(error),
      );
    };
    // Covers new messages (no toast here) and status changes alike
    const onNotification = (notification: AppNotification) => {
      if (notification.orderId === orderId) markRead();
    };

    markRead();
    socket.on("notification", onNotification);
    document.addEventListener("visibilitychange", markRead);
    return () => {
      socket.off("notification", onNotification);
      document.removeEventListener("visibilitychange", markRead);
    };
  }, [id, isOrderLoaded]);

  if (error) return <p>{error}</p>;
  if (!order) return <p>Chargement…</p>;

  const {
    id: orderId,
    title,
    description,
    stack,
    client,
    status,
    canChat,
    canPropose,
  } = order;

  const { unpaidProposal } = order;
  // Retour de Stripe : le webhook peut arriver quelques secondes après le client
  const isPaymentPending =
    searchParams.get("payment") === "success" &&
    order.canCancel &&
    (order.isOpen || Boolean(unpaidProposal));
  const isPaying =
    !isPaymentPending &&
    status === "searching" &&
    (proposals.length > 0 || Boolean(unpaidProposal));

  const isUnavailable = user?.availability === "unavailable";
  const showUnavailableButton =
    isUnavailable && order.isOpen && status === "searching" && !order.canCancel;

  async function handlePropose() {
    if (isUnavailable) {
      setAvailabilityMessage(
        "Vous devez passer en mode disponible pour vous proposer",
      );
      return;
    }
    setAvailabilityMessage("");
    setIsProposing(true);
    try {
      await proposeOnOrder(orderId);
      setProposalStatus("sent");
      setOrder(await getOrderById(orderId));
    } catch (err) {
      console.error(err);
      setProposalStatus("error");
    } finally {
      setIsProposing(false);
    }
  }

  async function handleWithdraw() {
    setIsProposing(true);
    try {
      await withdrawProposal(orderId);
      setProposalStatus("idle");
      setOrder(await getOrderById(orderId));
    } catch (err) {
      console.error(err);
      setProposalStatus("error");
    } finally {
      setIsProposing(false);
    }
  }

  async function handleOrderAction(action: "complete" | "validate" | "cancel") {
    setIsUpdating(true);
    setActionError("");
    try {
      if (action === "complete") await completeOrder(orderId);
      if (action === "validate") await validateOrder(orderId);
      if (action === "cancel") await cancelOrder(orderId);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action impossible");
    } finally {
      // Actualiser même si quelqu'un a déjà changé la commande dans un autre onglet.
      try {
        setOrder(await getOrderById(orderId));
      } catch {
        setActionError("Impossible d'actualiser la commande");
      }
      setIsUpdating(false);
    }
  }

  async function handleDecline(proposalId: number) {
    setAnsweringId(proposalId);
    setAnswerError("");
    try {
      await declineProposal(proposalId);
      setProposals((previous) => previous.filter((p) => p.id !== proposalId));
    } catch (err) {
      console.error(err);
      setAnswerError("Impossible de refuser la proposition");
    } finally {
      setAnsweringId(null);
    }
  }

  // Choisir un développeur, c'est payer : la commande démarre à la réception du webhook
  async function handleAccept(proposalId: number) {
    setAnsweringId(proposalId);
    setAnswerError("");
    try {
      window.location.assign(await createCheckout(proposalId));
    } catch (err) {
      setAnswerError(
        err instanceof Error ? err.message : "Impossible d'ouvrir le paiement",
      );
    } finally {
      setAnsweringId(null);
    }
  }

  return (
    <section className={style.orderBoard}>
      <h1>Commande</h1>
      <div className={style.layout}>
        <article className={style.orderCard}>
          <h3>{title}</h3>
          <p>{stack.name}</p>
          <p>{description}</p>
          <p>
            {client.firstname} {client.lastname.charAt(0)}
          </p>
          <div className={style.progress}></div>{" "}
          <p
            className={
              status === "cancelled"
                ? `${style.step} ${style.cancelled}`
                : style.step
            }
          >
            {STEPS[status]}
          </p>
          {order.status === "cancelled" &&
            order.cancelReason === "no_developer" && (
              <p> · Le développeur a refusé la proposition.</p>
            )}
          {order.status === "cancelled" &&
            order.cancelReason === "payment_failed" && (
              <p> · Le paiement a expiré.</p>
            )}
          {order.price && (
            <p>Forfait d&apos;une heure : {formatPrice(order.price)} €</p>
          )}
          {(canPropose ||
            order.hasPendingProposal ||
            showUnavailableButton) && (
            <button
              className={
                isUnavailable
                  ? `${style.button} ${style.buttonUnavailable}`
                  : style.button
              }
              onClick={handlePropose}
              disabled={isProposing || order.hasPendingProposal}
              aria-disabled={isUnavailable}
            >
              {order.hasPendingProposal
                ? "Proposition envoyée"
                : user?.priceHour
                  ? `Me proposer ${formatPrice(user.priceHour)} € / h`
                  : "Me proposer"}
            </button>
          )}
          {order.hasPendingProposal && (
            <button
              className={style.button}
              onClick={handleWithdraw}
              disabled={isProposing}
            >
              Retirer ma proposition
            </button>
          )}
          {isUnavailable && availabilityMessage && (
            <p role="alert" className={style.unavailableMessage}>
              {availabilityMessage}
            </p>
          )}
          {proposalStatus === "error" && (
            <p role="alert">Impossible d&apos;envoyer la proposition</p>
          )}
          {isPaymentPending && (
            <p role="status">Paiement reçu, mise à jour de la commande…</p>
          )}
          {!isPaymentPending && unpaidProposal && (
            <>
              <p>
                Le développeur recevra votre demande une fois le paiement
                effectué.
              </p>
              <button
                className={style.button}
                onClick={() => handleAccept(unpaidProposal.id)}
                disabled={answeringId !== null}
              >
                {answeringId !== null
                  ? "…"
                  : `Finaliser le paiement · ${formatPrice(unpaidProposal.priceHour)} €`}
              </button>
            </>
          )}
          {!isPaymentPending &&
            status === "searching" &&
            proposals.map((proposal) => (
              <div key={proposal.id}>
                <p>{proposal.developerName} se propose</p>

                <button
                  className={style.button}
                  onClick={() => handleAccept(proposal.id)}
                  disabled={answeringId !== null}
                >
                  {answeringId === proposal.id
                    ? "…"
                    : `Accepter et payer ${formatPrice(proposal.priceHour)} €`}
                </button>

                <button
                  className={style.cancelButton}
                  onClick={() => handleDecline(proposal.id)}
                  disabled={answeringId !== null}
                >
                  {answeringId === proposal.id ? "…" : "Refuser"}
                </button>
              </div>
            ))}
          {isPaying && (
            <p className={style.paymentNotice}>
              Forfait d&apos;une heure, débité seulement quand vous confirmez la
              fin du travail. Paiement fictif : utilisez la carte de test 4242
              4242 4242 4242.
            </p>
          )}
          {answerError && <p role="alert">{answerError}</p>}
          {order.canComplete && (
            <button
              className={style.button}
              disabled={isUpdating}
              onClick={() => handleOrderAction("complete")}
            >
              Terminer la commande
            </button>
          )}
          {order.canValidate && (
            <>
              {order.autoConfirmAt && (
                <ConfirmCountdown autoConfirmAt={order.autoConfirmAt} />
              )}
              <button
                className={style.button}
                disabled={isUpdating}
                onClick={() => handleOrderAction("validate")}
              >
                Confirmer le paiement
              </button>
            </>
          )}
          {order.canCancel && (
            <button
              className={style.cancelButton}
              disabled={isUpdating}
              onClick={() => handleOrderAction("cancel")}
            >
              Annuler la commande
            </button>
          )}
          {actionError && <p role="alert">{actionError}</p>}
        </article>

        {/* L'API décide : client ou développeur de la commande, et commande démarrée. La key remonte le chat à chaque changement de statut */}
        <div className={style.chatColumn}>
          {canChat ? (
            <Chat
              key={status}
              orderId={orderId}
              readOnly={status === "closed"}
            />
          ) : (
            <p className={style.chatClosed}>
              La messagerie s&apos;ouvre quand la commande démarre, pour le
              client et le développeur choisi.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
