"use client";

import { useLanding, type Landing } from "@/components/landing/LandingProvider";
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  Circle,
  FileText,
  LockKeyhole,
  MessageSquare,
  PackageCheck,
  Send,
  ShieldCheck,
  ShoppingCart,
  X,
} from "lucide-react";
import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { useViewport } from "./useViewport";

const stages = [
  { id: "enquiry", Icon: MessageSquare },
  { id: "quotation", Icon: FileText },
  { id: "purchase", Icon: ShoppingCart },
  { id: "delivered", Icon: PackageCheck },
] as const;

type EnquiryStage = (typeof stages)[number]["id"];

export default function TelemetryPanel() {
  const demo = useLanding().telemetry;
  const { requestedParts } = demo;
  const [message, setMessage] = useState("");
  const [submittedCount, setSubmittedCount] = useState(0);
  const enquiryItems = requestedParts.slice(0, submittedCount);
  const [stage, setStage] = useState<EnquiryStage | null>(null);
  const certificateDialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const hasEnteredViewport = useViewport(panel, { once: true });

  useEffect(() => {
    const item = requestedParts[submittedCount];
    if (!hasEnteredViewport || !item) return;
    let characterIndex = 0;
    let typingInterval: number | undefined;
    let sendTimeout: number | undefined;
    const startTimeout = window.setTimeout(() => {
      typingInterval = window.setInterval(() => {
        characterIndex += 1;
        setMessage(item.partName.slice(0, characterIndex));

        if (characterIndex >= item.partName.length) {
          window.clearInterval(typingInterval);
          sendTimeout = window.setTimeout(() => {
            const nextCount = submittedCount + 1;
            setSubmittedCount(nextCount);
            setMessage("");
            if (nextCount === requestedParts.length) setStage("enquiry");
          }, 500);
        }
      }, 85);
    }, 450);

    return () => {
      window.clearTimeout(startTimeout);
      if (typingInterval !== undefined) window.clearInterval(typingInterval);
      if (sendTimeout !== undefined) window.clearTimeout(sendTimeout);
    };
  }, [hasEnteredViewport, submittedCount, requestedParts]);

  useEffect(() => {
    if (stage !== "enquiry" && stage !== "purchase") {
      return;
    }

    const nextStage = stage === "enquiry" ? "quotation" : "delivered";
    const timeout = window.setTimeout(() => setStage(nextStage), 2800);

    return () => window.clearTimeout(timeout);
  }, [stage]);

  return (
    <div ref={panel}>
      <div className="telemetry-grid grid grid-cols-2 items-stretch gap-[17px] max-[760px]:gap-3 max-[520px]:grid-cols-1">
        <EnquiryChat
          stage={stage}
          items={enquiryItems}
          message={message}
          onAcceptQuote={() => setStage("purchase")}
        />
        <TrackingCard
          stage={stage}
          onViewCertificate={() => certificateDialog.current?.showModal()}
        />
      </div>
      <CertificateDialog certificateDialog={certificateDialog} />
    </div>
  );
}

type EnquiryChatProps = {
  stage: EnquiryStage | null;
  items: Landing["telemetry"]["requestedParts"];
  message: string;
  onAcceptQuote: () => void;
};

function EnquiryChat({ stage, items, message, onAcceptQuote }: EnquiryChatProps) {
  const demo = useLanding().telemetry;
const { enquiryNumber, requestedParts } = demo;
const quoteSummary = demo.quoteSummary
  .replace("{count}", String(requestedParts.length))
  .replace("{vendor}", () => demo.vendorName);


  const enquiryCreated = stage !== null;
  const quoteReady = enquiryCreated && stage !== "enquiry";
  const acceptedQuote = stage === "purchase" || stage === "delivered";

  return (
    <article className="interface-card chat-card">
      <div className="interface-head">
        <div className="vendor-identity">
          <span className="vendor-avatar">{demo.vendorInitials}</span>
          <span>
            <strong>{demo.vendorName}</strong>
            <small>{demo.vendorDescription}</small>
          </span>
        </div>
        <span className="encrypted-pill">
          <LockKeyhole size={11} /> {demo.encryptionLabel}
        </span>
      </div>
      <div className="chat-thread">
        {items.length > 0 && (
          <div className="enquiry-cart">
            <div className="enquiry-cart-head">
              <span>
                <ShoppingCart size={14} /> {demo.cartTitle}
              </span>
              <strong>#{enquiryNumber}</strong>
            </div>
            <table aria-label={demo.itemsLabel}>
              <thead>
                <tr>
                  <th scope="col">{demo.partLabel}</th>
                  <th scope="col">{demo.quantityLabel}</th>
                  <th scope="col">{demo.unitLabel}</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.partName}>
                    <td>{item.partName}</td>
                    <td>{item.quantity}</td>
                    <td>{item.unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {enquiryCreated && (
          <div className="chat-bubble chat-bubble--vendor">
            <p>
              <strong>{demo.createdTitle}</strong>{" "}
              {demo.createdMessage}
            </p>
            {quoteReady && (
              <div className="quote-card">
                <div className="quote-top">
                  <span>
                    <strong>{demo.quotedParts}</strong>
                    <small>{quoteSummary}</small>
                  </span>
                  <span className="fit-pill">
                    <Check size={11} /> {demo.quoteLabel}
                  </span>
                </div>
                <div className="quote-bottom">
                  <span>
                    {demo.totalLabel} <strong>{demo.price}</strong>{" "}
                    <small>{demo.taxLabel}</small>
                  </span>
                  <button
                    className={
                      acceptedQuote
                        ? "accept-quote accept-quote--done"
                        : "accept-quote"
                    }
                    type="button"
                    disabled={acceptedQuote}
                    onClick={onAcceptQuote}
                  >
                    {acceptedQuote ? (
                      <>
                        <Check size={12} /> {demo.acceptedLabel}
                      </>
                    ) : (
                      demo.acceptLabel
                    )}
                  </button>
                </div>
              </div>
            )}
            <small>{quoteReady ? demo.readyLabel : demo.receivedLabel}</small>
          </div>
        )}
      </div>
      {!enquiryCreated && (
        <div className="message-form">
          <input
            aria-label={demo.typingLabel}
            value={message}
            readOnly
            placeholder={demo.typingPlaceholder}
          />
          <button
            aria-label={demo.sendLabel}
            type="button"
            disabled
          >
            <Send size={15} />
          </button>
        </div>
      )}
    </article>
  );
}

function TrackingCard({ stage, onViewCertificate }: {
  stage: EnquiryStage | null;
  onViewCertificate: () => void;
}) {
  const demo = useLanding().telemetry;
  const { enquiryNumber } = demo;
  const stageIndex = stages.findIndex(({ id }) => id === stage);

  return (
    <article className="interface-card tracking-card">
      <div className="tracking-head">
        <div>
          <span className="micro-label">{demo.trackingTitle}</span>
          <strong>{demo.enquiryLabel} #{enquiryNumber}</strong>
        </div>
        <span className="qa-pill">
          {stage ? <Check size={12} /> : <Circle size={10} />}
          {stage ? demo.enquiryStages[stage].title : demo.awaitingLabel}
        </span>
      </div>
      <div
        className="tracking-steps"
        role="list"
        aria-label={demo.stepsLabel}
      >
        {stages.map(({ id, Icon }, index) => {
          const { title, description } = demo.enquiryStages[id];
          const isComplete = stageIndex > index;
          const isActive = stage === id;
          const StatusIcon = isComplete ? CheckCircle2 : Icon;

          return (
            <div
              className={`tracking-step ${
                isComplete
                  ? "tracking-step--complete"
                  : isActive
                    ? "tracking-step--active"
                    : "tracking-step--pending"
              }`}
              key={id}
              role="listitem"
              aria-current={isActive ? "step" : undefined}
            >
              <StatusIcon />
              <div>
                <span>
                  <strong>{title}</strong>
                  <small>
                    {isComplete
                      ? demo.completeLabel
                      : isActive
                        ? demo.progressLabel
                        : demo.upcomingLabel}
                  </small>
                </span>
                <p>{description}</p>
              </div>
            </div>
          );
        })}
      </div>
      <button
        className="certificate-banner"
        type="button"
        onClick={onViewCertificate}
      >
        <span className="certificate-icon">
          <ShieldCheck size={19} />
        </span>
        <span>
          <strong>{demo.certificateBanner}</strong>
          <small>{demo.certificateDescription}</small>
        </span>
        <span className="certificate-link">
          {demo.certificateLink} <ArrowUpRight size={13} />
        </span>
      </button>
    </article>
  );
}

function CertificateDialog({ certificateDialog }: {
  certificateDialog: RefObject<HTMLDialogElement | null>;
}) {
  const demo = useLanding().telemetry;
  const titleId = useId();

  return (
    <dialog
      ref={certificateDialog}
      className="certificate-modal"
      aria-labelledby={titleId}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;

        const bounds = event.currentTarget.getBoundingClientRect();
        const clickedBackdrop =
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom;
        if (clickedBackdrop) event.currentTarget.close();
      }}
    >
      <button
        type="button"
        className="modal-close"
        aria-label={demo.closeLabel}
        onClick={() => certificateDialog.current?.close()}
      >
        <X size={18} />
      </button>
      <span className="modal-seal">
        <ShieldCheck size={30} />
      </span>
      <span className="micro-label">{demo.assuranceLabel}</span>
      <h2 id={titleId}>{demo.certificateTitle}</h2>
      <p className="certificate-id">{demo.certificateReference}</p>
      <div className="certificate-details">
        {demo.certificateChecks.map((check) => (
          <span key={check}>
            <CheckCircle2 size={16} /> {check}
          </span>
        ))}
      </div>
      <form method="dialog">
        <button className="button button--primary modal-done">
          {demo.doneLabel} <Check size={15} />
        </button>
      </form>
    </dialog>
  );
}
