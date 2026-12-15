import { useState } from "react";
import {
  Archive, ArrowDown, ArrowUp, CalendarDays, ChevronLeft, ChevronRight,
  FilePenLine, Flag, Folder, FolderInput, Forward, Inbox, Mail, MailOpen, MailPlus,
  Paperclip, Printer, RefreshCw, Reply, ReplyAll, Search, Send, Settings, Trash2, type LucideIcon,
} from "lucide-react";
import type { ThreadSummary, View } from "../../ipc/types";
import { buildCommandContext } from "../../keyboard/context";
import { getCommands, runAvailableCommand, useShortcutHint, withShortcut } from "../../keyboard/registry";
import { buildFolderTree } from "../../lib/folders";
import { addressName, longTime, primaryCorrespondent, relativeTime } from "../../lib/format";
import { useMediaQuery } from "../../lib/useMediaQuery";
import { aggregateSyncStatuses } from "../../lib/syncStatus";
import {
  flattenThreads, tabCount, useAccounts, useFolders, useLabels, useSearch, useSplits, useTabTotals,
  useThreads, useUnreadCounts,
} from "../../queries/hooks";
import { SPLIT_IMPORTANT, SPLIT_OTHER, useUi, workspaceScreen } from "../../stores/ui";
import { FolderTree } from "../common/Sidebar";
import "./outlook.css";

type Action = [string, string, LucideIcon, string?];
const respond: Action[] = [
  ["reply", "Reply", Reply, "#8654a1"],
  ["reply-all", "Reply All", ReplyAll, "#8654a1"],
  ["forward", "Forward", Forward, "var(--info)"],
];
const move: Action = ["move-to-folder", "Move", FolderInput, "#a67619"];
const sync: Action = ["sync-now", "Send / Receive", RefreshCw, "#318555"];
const tabs: Record<string, [string, Action[]][]> = {
  File: [["Accounts", [["open-account-settings", "Accounts", Mail], ["open-settings", "Options", Settings]]],
    ["Print", [["print-thread", "Print", Printer]]]],
  Home: [
    ["New", [["compose", "New Email", MailPlus, "var(--info)"]]],
    ["Delete", [["trash", "Delete", Trash2, "#b74034"], ["mark-done", "Archive", Archive, "#388257"]]],
    ["Respond", respond],
    ["Move", [move]],
    ["Tags", [["read", "Unread / Read", MailOpen, "var(--info)"], ["star", "Flag", Flag, "#c44037"]]],
  ],
  "Send / Receive": [["Send & Receive", [sync, ["go-outbox", "Outbox", Send]]]],
  Folder: [["Organize", [move, ["manage-labels", "Labels", Folder], ["edit-splits", "Inbox Tabs", Inbox]]]],
  View: [["Layout", [["toggle-sidebar", "Folder Pane", Folder], ["open-settings", "Settings", Settings]]],
    ["Zoom", [["zoom-in", "Zoom In", Search], ["zoom-out", "Zoom Out", Search]]]],
};

function Actions({ actions }: { actions: Action[] }) {
  // Commands are shared with keyboard dispatch. Re-evaluate when their targets change.
  useUi(s => s.selectedThreadId);
  useUi(s => s.selection);
  useUi(s => s.openThreadId);
  useUi(s => s.composer);
  useUi(s => s.panel);
  useUi(s => !!(s.moveTarget || s.snoozeTarget || s.labelTarget || s.contextMenu || s.paletteOpen || s.helpOpen));
  useUi(workspaceScreen);
  const hint = useShortcutHint();
  const ctx = buildCommandContext();
  return actions.map(([id, label, Icon, color]) => {
    const command = getCommands().find(c => c.id === id);
    if (!command) return null;
    return (
      <button key={id} title={withShortcut(label, hint(id))}
        disabled={command.when && !command.when(ctx)} onClick={() => runAvailableCommand(command)}>
        <Icon color={color} strokeWidth={1.55} aria-hidden />
        {label}
      </button>
    );
  });
}

export function OutlookRibbon() {
  const [tab, setTab] = useState("Home");
  const [query, setQuery] = useState("");
  const account = useUi(s => s.accountFilter);
  const accounts = useAccounts().data;
  const mailbox = accounts?.find(a => a.id === account)?.email ?? "All Accounts";
  const openSearch = useUi(s => s.openSearch);
  return (
    <header className="ol-ribbon">
      <div className="ol-title" data-tauri-drag-region>
        <Actions actions={[["sync-now", "Send / Receive", RefreshCw]]} />
        <span data-tauri-drag-region>{mailbox} – Comail</span>
        <Actions actions={[["open-settings", "Settings", Settings]]} />
      </div>
      <nav aria-label="Ribbon">
        {Object.keys(tabs).map(name =>
          <button key={name} aria-pressed={tab === name} onClick={() => setTab(name)}>{name}</button>
        )}
      </nav>
      <div className="ol-tools">
        {tabs[tab].map(([name, actions]) => (
          <div className="ol-group" key={name}>
            <Actions actions={actions} />
            <span>{name}</span>
          </div>
        ))}
        <form role="search" onSubmit={e => {
          e.preventDefault();
          openSearch({ query });
          setQuery("");
        }}>
          <input type="search" aria-label="Search Current Mailbox" placeholder="Search Current Mailbox"
            value={query} onChange={e => setQuery(e.target.value)} />
          <button aria-label="Search"><Search size={17} /></button>
        </form>
      </div>
    </header>
  );
}

const folders: [View, string, LucideIcon][] = [
  ["inbox", "Inbox", Inbox], ["drafts", "Drafts", FilePenLine], ["sent", "Sent Items", Send],
  ["trash", "Deleted Items", Trash2], ["done", "Archive", Archive], ["spam", "Junk Email", Mail],
  ["outbox", "Outbox", Send], ["starred", "Flagged", Flag], ["snoozed", "Snoozed", Folder],
  ["aside", "Set Aside", Folder], ["all", "All Mail", Folder],
];

export function OutlookFolders() {
  const [collapsed, setCollapsed] = useState(new Set<string>());
  const wide = useMediaQuery("(min-width: 960px)");
  const toggled = useUi(s => s.outlookFoldersToggled);
  const expanded = wide !== toggled;
  const account = useUi(s => s.accountFilter);
  const view = useUi(s => s.view);
  const label = useUi(s => s.labelFilter);
  const folder = useUi(s => s.folderFilter);
  const split = useUi(s => s.splitId);
  const set = useUi(s => s.set);
  const accounts = useAccounts().data ?? [];
  const counts = useUnreadCounts(account).data;
  const labels = useLabels().data ?? [];
  const splits = useSplits().data ?? [];
  const tree = buildFolderTree(useFolders(account).data ?? []);
  const go = (view: View, id: number | null = null) => {
    useUi.getState().setView(view, id);
    if (!wide) set({ outlookFoldersToggled: false });
  };
  return (
    <aside className="ol-folders" aria-label="Folders">
      <div className="ol-account">
        {expanded && (
          <select aria-label="Mailbox" value={account ?? ""} onChange={e => {
            useUi.getState().setAccountFilter(Number(e.target.value) || null);
            go("inbox");
          }}>
            <option value="">All Accounts</option>
            {accounts.map(a => <option key={a.id} value={a.id}>{a.email}</option>)}
          </select>
        )}
        <button aria-label="Folder Pane" aria-expanded={expanded}
          onClick={() => set({ outlookFoldersToggled: !toggled })}>
          {expanded ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
        </button>
      </div>
      {expanded ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          {folders.map(([key, name, Icon]) => {
            const count = key === "inbox" ? counts?.inbox : counts?.views[key];
            return (
              <button key={key} className="ol-folder" aria-current={view === key && !label && !folder && !(split && split > 0)}
                onClick={() => go(key)}>
                <Icon size={15} />{name}{!!count && <strong>{count}</strong>}
              </button>
            );
          })}
          <FolderTree nodes={tree} depth={0} collapsed={collapsed} folderFilter={folder}
            onSelect={useUi.getState().selectFolder}
            onToggle={key => {
              const next = new Set(collapsed);
              if (!next.delete(key)) next.add(key);
              setCollapsed(next);
            }} />
          {splits.length > 0 && <h3>Inbox Tabs</h3>}
          {splits.map(s => (
            <button key={s.id} className="ol-folder" aria-current={split === s.id} onClick={() => go("inbox", s.id)}>
              <Folder size={15} /><span className="truncate">{s.name}</span>
            </button>
          ))}
          {labels.length > 0 && <h3>Labels</h3>}
          {labels.map(l => (
            <button key={l.id} className="ol-folder" aria-current={label === l.id} onClick={() => useUi.getState().selectLabel(l.id)}>
              <Folder size={15} color={l.color} /><span className="truncate">{l.name}</span>
            </button>
          ))}
        </div>
      ) : <button className="flex-1 [writing-mode:vertical-rl]" onClick={() => go("inbox")}>Inbox</button>}
      <div className="ol-modules">
        <button title="Mail" onClick={() => go("inbox")}><Mail size={21} /></button>
        {expanded && <button title="Calendar" onClick={() => set({ calendarScreen: true, calendarDrawer: null, calendarFocusDay: null })}><CalendarDays size={21} /></button>}
      </div>
    </aside>
  );
}

export function OutlookListHeader({ title, oldestFirst, onSort }: {
  title: string; oldestFirst: boolean; onSort: () => void;
}) {
  const split = useUi(s => s.splitId);
  const inbox = useUi(s => s.view === "inbox" && !s.labelFilter && !s.folderFilter);
  const setView = useUi(s => s.setView);
  return (
    <div className="ol-sort">
      {inbox && (split == null || split < 0) ? (
        <>
          <button aria-pressed={split == null} onClick={() => setView("inbox", null)}>All</button>
          <button aria-pressed={split === SPLIT_IMPORTANT} onClick={() => setView("inbox", SPLIT_IMPORTANT)}>Focused</button>
          <button aria-pressed={split === SPLIT_OTHER} onClick={() => setView("inbox", SPLIT_OTHER)}>Other</button>
        </>
      ) : <strong className="truncate">{title}</strong>}
      <button title={oldestFirst ? "Newest first" : "Oldest first"} onClick={onSort}>
        By Date {oldestFirst ? <ArrowUp size={14} /> : <ArrowDown size={14} />}
      </button>
    </div>
  );
}

export function OutlookRow({ thread, selfEmails, preview }: {
  thread: ThreadSummary; selfEmails: Set<string>; preview: boolean;
}) {
  const from = primaryCorrespondent(thread.participants, selfEmails);
  return (
    <>
      <div className="ol-sender">
        <span className="truncate">{from && addressName(from)}</span>
        {thread.hasAttachments && <Paperclip size={14} />}
        {thread.isStarred && <Flag size={14} color="#c44037" />}
      </div>
      <div className="ol-subject">
        <span className="truncate">{thread.subject || "(No subject)"}</span>
        <time title={longTime(thread.lastMessageAt)}>{relativeTime(thread.lastMessageAt)}</time>
      </div>
      {preview && <div className="truncate text-ink-muted">{thread.snippet}</div>}
    </>
  );
}

export function EmptyReader() {
  return (
    <div className="ol-empty">
      <MailOpen size={56} strokeWidth={1} />
      Select an item to read
    </div>
  );
}

export function ReadingHeader({ subject }: { subject: string }) {
  return (
    <header className="ol-reader">
      <div>
        <button aria-label="Back to list" onClick={() => useUi.getState().openThread(null)}><ChevronLeft size={16} /></button>
        <Actions actions={respond} />
      </div>
      <h1>{subject || "(No subject)"}</h1>
    </header>
  );
}

export function OutlookStatus() {
  const account = useUi(s => s.accountFilter);
  const view = useUi(s => s.view);
  const split = useUi(s => s.splitId);
  const label = useUi(s => s.labelFilter);
  const folder = useUi(s => s.folderFilter);
  const searching = useUi(s => s.searchOpen);
  const query = useUi(s => s.searchQuery);
  const search = useSearch(searching ? query : "", account);
  const list = useThreads(view, view === "inbox" ? split : null, account, label, folder);
  const rows = searching ? search.data?.threads ?? [] : flattenThreads(list.data);
  const inInbox = !searching && view === "inbox" && folder == null;
  const counts = useUnreadCounts(account, inInbox).data;
  const totals = useTabTotals(account, inInbox).data;
  const tab = { splitId: split ?? undefined, labelId: label ?? undefined };
  const total = inInbox ? (split == null && label == null ? totals?.inbox : tabCount("all", tab, counts, totals)) : undefined;
  const unread = inInbox ? tabCount("unread", tab, counts, totals) : undefined;
  const statuses = useUi(s => s.syncStatuses);
  const accounts = useAccounts().data?.filter(a => account == null || a.id === account) ?? [];
  const states = accounts.map(a => statuses[a.id]?.state ?? a.syncState);
  const sync = aggregateSyncStatuses(statuses, account);
  const mailbox = accounts.length === 1 ? accounts[0].email : "All Accounts";
  // Cached body downloads and indexing can continue after folder sync is idle.
  const updating = sync.foregroundSyncing || states.includes("syncing") || sync.background?.phase === "headers";
  const status = states.includes("offline") ? "Offline" : states.includes("needs_reauth") ? "Sign in required"
    : states.includes("error") ? "Sync error" : updating ? "Updating folders…"
      : states.length ? `All folders are up to date.   Connected to: ${mailbox}` : "Connecting…";
  return (
    <footer className="ol-status">
      <span>Items: {total ?? rows.length}{total == null && !searching && list.hasNextPage && "+"}</span>
      <span>Unread: {unread ?? rows.filter(t => t.unreadCount > 0).length}</span>
      <span className="ms-auto truncate whitespace-pre" title={accounts.map(a => a.email).join(", ")}>{status}</span>
    </footer>
  );
}
