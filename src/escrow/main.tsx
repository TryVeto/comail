import { createRoot } from "react-dom/client";
import {
  AppWindow, ArrowDownToLine, ArrowLeft, ArrowRight, ChevronRight, CircleHelp, ExternalLink,
  FileText, Inbox, Mail, PanelRight, Pencil, Search, Settings2, ShieldAlert, X,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { MicrosoftLogo } from "../components/onboarding/MicrosoftLogo";
import { matchFile, recapFor, type Evidence } from "./recap";
import { files, sampleMail, type SampleMail } from "./samples";
import { indexSampleMail, searchSampleMail } from "./search";
import "@fontsource-variable/geist";
import "../themes/app.css";
import "./preview.css";

type View = "setup" | "inbox" | "drafts" | "download";
type Location = { view: View; mail?: string; recap?: boolean };

function readLocation(): Location {
  const params = new URLSearchParams(window.location.search);
  const view = params.get("view");
  const mail = params.get("mail") ?? undefined;
  return {
    view: view === "inbox" || view === "drafts" || view === "download" ? view : "setup",
    mail: sampleMail.some((sample) => sample.id === mail) ? mail : undefined,
    recap: params.get("recap") === "1",
  };
}

function linkTo({ view, mail, recap }: Location) {
  const params = new URLSearchParams({ view });
  if (mail) params.set("mail", mail);
  if (recap) params.set("recap", "1");
  return `?${params}`;
}

const draftKey = "comail-escrow-preview:drafts:v1";

function readDrafts(): Record<string, string> {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(draftKey) ?? "{}");
    if (!saved || typeof saved !== "object") return {};
    return Object.fromEntries(Object.entries(saved).filter(([id, body]) =>
      typeof body === "string" && sampleMail.some((mail) => mail.id === id),
    ));
  } catch {
    return {};
  }
}

const sampleStart: Location = { view: "inbox", mail: "oak-05" };
const sampleOpeningMail = sampleMail.find((mail) => mail.id === sampleStart.mail)!;
const sampleMailbox = "hayden@beachpacific.test";
const newest = [...sampleMail].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
const searchIndex = indexSampleMail(newest);
const fileMessages = files.map((file) => ({
  file, messages: newest.filter((mail) => matchFile(mail)?.id === file.id),
}));
const unmatched = newest.filter((mail) => !matchFile(mail));
const day = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "America/Los_Angeles" });

function prettyDate(mail: SampleMail) {
  return day.format(new Date(mail.date));
}

function Wordmark() {
  return <a className="esc-wordmark" href={linkTo({ view: "setup" })}>
    <span className="esc-mark" aria-hidden="true"><Mail size={17} /></span><strong>Comail</strong><span>by Veto</span>
  </a>;
}

function PageFrame({ children, view }: { children: ReactNode; view: "download" | "setup" }) {
  return <div className="esc-page">
    <header className="esc-page-header">
      <Wordmark />
      {view === "download"
        ? <a href={linkTo({ view: "setup" })}>Open preview <ArrowRight size={14} /></a>
        : <a href={linkTo({ view: "download" })}><ArrowDownToLine size={15} /> Windows download</a>}
    </header>
    {children}
    <footer className="esc-page-footer">Veto · Fictional pilot preview</footer>
  </div>;
}

function Setup() {
  const [step, setStep] = useState<"start" | "simulate" | "approved" | "admin" | "error">("start");
  const [result, setResult] = useState<"approved" | "admin" | "error">("approved");
  const headingRef = useRef<HTMLHeadingElement>(null);

  function change(next: typeof step) {
    setStep(next);
    requestAnimationFrame(() => headingRef.current?.focus());
  }

  return <PageFrame view="setup">
    <main className="esc-setup">
      <h1 ref={headingRef} tabIndex={-1}>{{
        start: "Set up your work inbox",
        simulate: "Microsoft 365 sign-in preview",
        approved: "Sample inbox ready",
        admin: "Your admin needs to approve access",
        error: "We couldn’t connect this account",
      }[step]}</h1>
      {step === "start" && <>
        <p>Practice Microsoft 365 setup for a read-only Windows pilot. In a qualified Windows build, Microsoft sign-in opens in your default browser.</p>
        <button className="co-provider-btn esc-provider" type="button" onClick={() => change("simulate")}>
          <MicrosoftLogo size={20} /> <span>Continue with Microsoft 365</span> <ArrowRight size={17} />
        </button>
        <a className="esc-quiet-link" href={linkTo(sampleStart)}>Skip to the sample inbox <ArrowRight size={15} /></a>
        <p className="esc-small">Preview only. No email address, password, or tenant access required.</p>
      </>}
      {step === "simulate" && <>
        <p>Practice with <strong>{sampleMailbox}</strong>. This step stays here and never contacts Microsoft.</p>
        <label className="esc-select-label">Simulated sign-in result
          <select value={result} onChange={(event) => setResult(event.target.value as typeof result)}>
            <option value="approved">Account approved</option>
            <option value="admin">Admin approval required</option>
            <option value="error">Sign-in failed</option>
          </select>
        </label>
        <div className="esc-actions">
          <button className="esc-primary" type="button" onClick={() => change(result)}>Continue with sample account</button>
          <button className="esc-secondary" type="button" onClick={() => change("start")}>Back</button>
        </div>
      </>}
      {step === "approved" && <>
        <p>{sampleMailbox} is ready. The inbox contains {sampleMail.length} fictional messages, including one without a file match.</p>
        <a className="esc-primary" href={linkTo(sampleStart)}>Open sample inbox <ArrowRight size={16} /></a>
      </>}
      {step === "admin" && <>
        <p>Some Microsoft 365 organizations block new apps until an administrator approves them. In a real setup, ask your Microsoft 365 admin to review the app and its permissions.</p>
        <p className="esc-small">Simulation: no request was sent to anyone.</p>
      </>}
      {step === "error" && <>
        <p>Comail couldn’t finish sign-in. In a qualified Windows build, try again in your default browser. If it still fails, ask your admin to check the app registration.</p>
        <p className="esc-small">Simulation: no account was connected.</p>
      </>}
      {(step === "admin" || step === "error") && <div className="esc-actions">
        <button className="esc-primary" type="button" onClick={() => change("simulate")}>Try again</button>
        <a className="esc-quiet-link" href={linkTo(sampleStart)}>Open sample inbox instead <ArrowRight size={15} /></a>
      </div>}
    </main>
  </PageFrame>;
}

function Download() {
  const recap = recapFor(sampleOpeningMail);
  return <PageFrame view="download">
    <main className="esc-download">
      <div className="esc-download-main">
        <h1>Comail for Windows</h1>
        <p>Find escrow email by file number, property address, or a person’s name. The planned pilot keeps Outlook as-is and uses read-only mailbox access with AI off.</p>
        <a className="esc-primary" href={linkTo({ ...sampleStart, recap: true })}>Try the sample inbox <ArrowRight size={17} /></a>
        <section className="esc-release" aria-labelledby="windows-x64">
          <AppWindow size={24} aria-hidden="true" />
          <div>
            <h2 id="windows-x64">Windows x64 pilot</h2>
            <strong>Installer unavailable</strong>
            <p>There’s no signed, verified Veto installer for this pilot yet. The browser preview works today with fictional email.</p>
            <details>
              <summary>What needs to be verified?</summary>
              <p>Publisher signature, a clean Windows x64 install, in-app update, and retained Microsoft 365 sign-in after a restart in an approved test tenant.</p>
            </details>
          </div>
        </section>
      </div>
      <aside className="esc-download-proof" aria-label="Example file recap">
        <div className="esc-proof-title"><PanelRight size={18} /> <strong>File recap</strong><span>Fictional demo</span></div>
        <div className="esc-proof-body">
          <p className="esc-file-id">#{recap?.file.id}</p>
          <h2>{recap?.file.address}</h2>
          <p>{recap?.file.city}</p>
          <h3>Latest update</h3>
          <blockquote>{recap?.latest?.quote}</blockquote>
          <p className="esc-proof-source"><FileText size={14} /> {recap?.latest?.mail.subject}</p>
          <p className="esc-sample-only">The recap uses bundled sample emails. It isn’t part of the live search pilot.</p>
          <a className="esc-quiet-link" href={linkTo({ ...sampleStart, recap: true })}>Open this file in the sample inbox <ArrowRight size={15} /></a>
        </div>
      </aside>
    </main>
  </PageFrame>;
}

function Source({ evidence, open }: { evidence: Evidence; open: (id: string) => void }) {
  const { mail, quote } = evidence;
  return <div className="esc-source">
    <blockquote>{quote}</blockquote>
    <a href={linkTo({ view: "inbox", mail: mail.id, recap: true })} onClick={(event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      open(mail.id);
    }}>
      <FileText size={14} aria-hidden="true" />
      <span>{mail.subject}<small>{mail.sender} · {prettyDate(mail)}</small></span>
      <ExternalLink size={13} className="esc-source-arrow" aria-hidden="true" />
    </a>
  </div>;
}

function Recap({ mail, close, open }: { mail: SampleMail; close: () => void; open: (id: string) => void }) {
  const recap = recapFor(mail);
  return <aside id="esc-file-recap" className="esc-recap" aria-labelledby="esc-recap-title">
    <header className="esc-panel-title">
      <h2 id="esc-recap-title"><PanelRight size={17} /> File recap</h2>
      <button type="button" className="esc-icon" aria-label="Close file recap" onClick={close}><X size={17} /></button>
    </header>
    {!recap ? <div className="esc-recap-body">
      <CircleHelp size={24} aria-hidden="true" />
      <h3>No matching escrow file</h3>
      <p>This message doesn’t identify a single file by number or property address. No recap or requests were added.</p>
    </div> : <div className="esc-recap-body">
      <p className="esc-file-id">#{recap.file.id}</p>
      <h3 className="esc-property">{recap.file.address}</h3>
      <p>{recap.file.city}</p>
      <p className="esc-sample-only">Fictional recap · No AI used</p>
      <section className="esc-recap-section">
        <h3>Latest update</h3>
        {recap.latest ? <Source evidence={recap.latest} open={open} /> : <p>No update available.</p>}
      </section>
      <section className="esc-recap-section">
        <h3>Open items <span>{recap.openItems.length}</span></h3>
        {recap.openItems.length === 0 && <p>No open requests in the grouped email.</p>}
        <ul>
          {recap.openItems.map((item) => <li key={item.title}>
            <h4>{item.title}</h4>
            <p className="esc-owner">Owner: {item.owner?.name ?? "Not stated in email"}</p>
            <Source evidence={item.request} open={open} />
            {item.owner && <details className="esc-owner-source">
              <summary>Owner evidence</summary>
              <Source evidence={item.owner.source} open={open} />
            </details>}
          </li>)}
        </ul>
      </section>
      {recap.reviewCount > 0 && <p className="esc-review-note"><ShieldAlert size={16} /> {recap.reviewCount} email needs review and is excluded from this recap.</p>}
    </div>}
  </aside>;
}

function MailRow({ mail, selected, onClick }: { mail: SampleMail; selected: boolean; onClick: () => void }) {
  return <li>
    <button type="button" className="esc-mail-row" aria-current={selected ? "true" : undefined} onClick={onClick}>
      <span><strong>{mail.sender}</strong><time dateTime={mail.date}>{prettyDate(mail)}</time></span>
      <span>{mail.subject}{mail.needsReview && <ShieldAlert size={14} aria-label="Needs review" />}</span>
    </button>
  </li>;
}

function DraftEditor({ mail, saved, save }: { mail: SampleMail; saved: string; save: (body: string) => boolean }) {
  const [body, setBody] = useState(saved);
  const [notice, setNotice] = useState("");
  return <form className="esc-draft" onSubmit={(event) => {
    event.preventDefault();
    const text = body.trim();
    if (!text) return;
    setNotice(save(text) ? "Saved to this browser’s Drafts." : "This browser couldn’t save the draft. Your text is still here.");
  }}>
    <label htmlFor="esc-reply">Reply draft</label>
    <p className="esc-small">To: {mail.sender}</p>
    <textarea id="esc-reply" rows={5} value={body} onChange={(event) => {
      setBody(event.target.value);
      setNotice("");
    }} />
    <div className="esc-actions">
      <button type="submit" className="esc-primary" disabled={!body.trim() || body.trim() === saved}>Save local draft</button>
      <span className="esc-small" role="status">{notice || "This preview has no Send action."}</span>
    </div>
  </form>;
}

function Desk({ place, setPlace }: { place: Location; setPlace: (next: Location) => void }) {
  const [drafts, setDrafts] = useState(readDrafts);
  const [editing, setEditing] = useState<string>();
  const [query, setQuery] = useState("");
  const jump = useRef<HTMLDialogElement>(null);
  const messageTitle = useRef<HTMLHeadingElement>(null);
  const recapToggle = useRef<HTMLButtonElement>(null);
  const isDrafts = place.view === "drafts";
  const selected = sampleMail.find((mail) => mail.id === place.mail && (!isDrafts || mail.id in drafts));
  const recapOpen = Boolean(selected && place.recap && !isDrafts);
  const savedMail = newest.filter((mail) => mail.id in drafts);

  function openJump() {
    setQuery("");
    jump.current?.showModal();
  }

  function setRecap(open: boolean) {
    setPlace({ ...place, recap: open });
    requestAnimationFrame(() => {
      if (open) document.querySelector<HTMLButtonElement>("#esc-file-recap button")?.focus();
      else recapToggle.current?.focus();
    });
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (jump.current?.open) jump.current.close();
        else openJump();
      }
      if (event.key === "Escape" && recapOpen && !jump.current?.open && !event.defaultPrevented) {
        setPlace({ ...place, recap: false });
        requestAnimationFrame(() => recapToggle.current?.focus());
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [place, setPlace, recapOpen]);

  function select(id: string, source = false) {
    const narrow = window.matchMedia("(max-width: 720px)").matches;
    setEditing(undefined);
    setPlace({ view: isDrafts && !source ? "drafts" : "inbox", mail: id, recap: recapOpen && !(narrow && source) });
    requestAnimationFrame(() => {
      messageTitle.current?.focus();
      messageTitle.current?.scrollIntoView({ block: "start" });
    });
  }

  function saveDraft(mail: SampleMail, body: string) {
    try {
      const next = { ...readDrafts(), [mail.id]: body };
      window.localStorage.setItem(draftKey, JSON.stringify(next));
      setDrafts(next);
      return true;
    } catch {
      return false;
    }
  }

  const rows = (messages: SampleMail[]) => <ul>
    {messages.map((mail) => <MailRow key={mail.id} mail={mail} selected={selected?.id === mail.id} onClick={() => select(mail.id)} />)}
  </ul>;
  const options = searchSampleMail(searchIndex, query);
  const selectedFile = selected && matchFile(selected);

  return <div className="esc-desk" data-recap={recapOpen} data-selected={Boolean(selected)}>
    <header className="esc-desk-header">
      <Wordmark />
      <button type="button" className="esc-jump" onClick={openJump}><Search size={16} /> <span>Find mail or file</span><kbd>Ctrl K</kbd></button>
      <a className="esc-download-link" href={linkTo({ view: "download" })}><ArrowDownToLine size={16} /> <span>Windows download</span></a>
    </header>
    <nav className="esc-rail" aria-label="Workspace">
      <a aria-current={!isDrafts ? "page" : undefined} href={linkTo({ view: "inbox" })}><Inbox size={19} /> Inbox</a>
      <a aria-current={isDrafts ? "page" : undefined} href={linkTo({ view: "drafts" })}><Pencil size={18} /> Drafts</a>
      <a href={linkTo({ view: "setup" })}><Settings2 size={18} /> Setup</a>
    </nav>
    <aside className="esc-mail-list" aria-labelledby="esc-inbox-title">
      <header><h1 id="esc-inbox-title">{isDrafts ? "Drafts" : "Escrow inbox"}</h1>
        <p>{isDrafts ? `${savedMail.length} saved locally` : `${files.length} files · ${sampleMail.length} sample emails`}</p></header>
      {isDrafts ? (savedMail.length ? rows(savedMail) : <p className="esc-empty-list">No saved drafts yet.</p>) : <>
        {fileMessages.map(({ file, messages }) => <section key={file.id} aria-label={`File ${file.id}`}>
          <h2>{file.address} <span>#{file.id}</span></h2>
          {rows(messages)}
        </section>)}
        <section aria-label="Unmatched messages"><h2>Unmatched <span>{unmatched.length}</span></h2>{rows(unmatched)}</section>
      </>}
    </aside>
    <main className="esc-reader" aria-label="Selected email" tabIndex={0}>
      {selected ? <>
        <div className="esc-reader-toolbar">
          <button type="button" className="esc-back esc-secondary" onClick={() => setPlace({ view: place.view })}>
            <ArrowLeft size={16} /> {isDrafts ? "Drafts" : "Inbox"}
          </button>
          <span>{selectedFile ? `File #${selectedFile.id}` : "Unmatched email"}</span>
          {!isDrafts && <button type="button" className="esc-secondary" aria-expanded={recapOpen}
            aria-controls={recapOpen ? "esc-file-recap" : undefined} ref={recapToggle} onClick={() => setRecap(!recapOpen)}>
            <PanelRight size={17} /> File recap
          </button>}
        </div>
        <article className="esc-message">
          <h1 tabIndex={-1} ref={messageTitle}>{isDrafts ? "Re: " : ""}{selected.subject}</h1>
          <div className="esc-sender">
            <span className="esc-avatar" aria-hidden="true">{selected.sender.split(" ").map((part) => part[0]).join("")}</span>
            <div><strong>{selected.sender}</strong><small>{isDrafts ? "Original sender" : `To ${sampleMailbox}`}</small></div>
            <time dateTime={selected.date}>{prettyDate(selected)}</time>
          </div>
          {selected.needsReview && <p className="esc-review-note"><ShieldAlert size={17} /> Needs review. This email is excluded from the recap and cannot be replied to in the preview.</p>}
          {!isDrafts && <div className="esc-message-body">{selected.body}</div>}
          {!selected.needsReview && ((editing === selected.id || isDrafts)
            ? <DraftEditor key={selected.id} mail={selected} saved={drafts[selected.id] ?? ""} save={(body) => saveDraft(selected, body)} />
            : <button type="button" className="esc-secondary" onClick={() => setEditing(selected.id)}><Pencil size={16} /> {drafts[selected.id] ? "Edit sample draft" : "Stage a sample reply"}</button>)}
        </article>
      </> : <div className="esc-reader-empty"><Inbox size={28} /><h2>{isDrafts ? "Choose a draft" : "Choose an email"}</h2>
        <p>{isDrafts ? "Any reply you save in this browser will appear here." : "Select a message to read it and see its file recap."}</p></div>}
    </main>
    {selected && recapOpen && <Recap mail={selected} close={() => setRecap(false)} open={(id) => select(id, true)} />}
    <footer className="esc-status"><span><span className="esc-status-dot" /> Sample mailbox</span><span>Local drafts only</span></footer>
    <dialog ref={jump} className="esc-dialog" aria-labelledby="esc-jump-title">
      <div className="esc-panel-title"><h2 id="esc-jump-title">Find mail or file</h2>
        <button className="esc-icon" type="button" aria-label="Close search" onClick={() => jump.current?.close()}><X size={17} /></button></div>
      <input aria-label="Search by file number, property address, or person" placeholder="File number, property address, or person" value={query} onChange={(event) => setQuery(event.target.value)} autoFocus />
      <p className="esc-search-count" role="status">{options.length} matching {options.length === 1 ? "email" : "emails"}</p>
      {options.length ? <ul>{options.map((mail) => <li key={mail.id}><button type="button" className="esc-mail-row" onClick={() => {
        jump.current?.close();
        select(mail.id, true);
      }}><span>{mail.subject}<ChevronRight size={15} /></span><span>{mail.sender} · {prettyDate(mail)}</span></button></li>)}</ul>
        : <p>No sample messages match.</p>}
    </dialog>
  </div>;
}

function EscrowPreview() {
  const [place, setState] = useState(readLocation);
  useEffect(() => {
    const onPop = () => setState(readLocation());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  function setPlace(next: Location) {
    const url = linkTo(next);
    if (window.location.search !== url) window.history.pushState(null, "", url);
    setState(next);
  }

  if (place.view === "setup") return <Setup />;
  if (place.view === "download") return <Download />;
  return <Desk place={place} setPlace={setPlace} />;
}

createRoot(document.getElementById("root")!).render(<EscrowPreview />);
