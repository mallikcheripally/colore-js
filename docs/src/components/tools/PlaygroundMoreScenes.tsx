'use client';

import { useEffect, useId, useRef, useState, type CSSProperties, type DragEvent } from 'react';
import {
  ArrowDown, ArrowUp, Check, CheckCircle2, CirclePlay, CloudUpload, CornerDownLeft, FileText, Flag,
  Inbox as InboxIcon, Mail, MailOpen, MessageSquare, Plug, ReceiptText, Search, Send, X,
} from 'lucide-react';
import { Scene } from './PlaygroundScene';
import styles from './PlaygroundScene.module.css';
import local from './PlaygroundMoreScenes.module.css';

function fileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function FileReview() {
  const input = useRef<HTMLInputElement>(null);
  const chooseButton = useRef<HTMLButtonElement>(null);
  const reviewButton = useRef<HTMLButtonElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [reviewed, setReviewed] = useState(false);
  const [dragging, setDragging] = useState(false);

  function chooseFile(selected: File | undefined) {
    if (!selected) return;
    setFile(selected);
    setReviewed(false);
    requestAnimationFrame(() => reviewButton.current?.focus());
  }

  function acceptDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    chooseFile(event.dataTransfer.files[0]);
  }

  return (
    <Scene title="File review" compact>
      <div className={local.fileArea} data-drop-active={dragging || undefined} onDrop={acceptDrop} onDragOver={event => {
        if (!event.dataTransfer.types.includes('Files')) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
        setDragging(true);
      }} onDragLeave={event => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDragging(false);
      }}>
        <input ref={input} type="file" hidden onChange={event => {
          chooseFile(event.currentTarget.files?.[0]);
          event.currentTarget.value = '';
        }} />
        {file ? (
          <>
            <div className={local.fileSummary}>
              <span className={local.fileIcon}><FileText size={21} aria-hidden="true" /></span>
              <div className={local.fileName}>
                <strong title={file.name}>{file.name}</strong>
                <span>{fileSize(file.size)}</span>
              </div>
              <button type="button" className={styles.iconButton} aria-label="Remove file" onClick={() => {
                setFile(null);
                setReviewed(false);
                requestAnimationFrame(() => chooseButton.current?.focus());
              }}><X size={16} aria-hidden="true" /></button>
            </div>
            <div className={local.fileActions}>
              <button type="button" className={styles.outlineButton} onClick={() => input.current?.click()}>Replace</button>
              <button ref={reviewButton} type="button" className={reviewed ? styles.outlineButton : styles.button} aria-pressed={reviewed} onClick={() => setReviewed(value => !value)}>
                {reviewed && <Check size={13} aria-hidden="true" />}<span>{reviewed ? 'Reviewed' : 'Mark reviewed'}</span>
              </button>
            </div>
          </>
        ) : (
          <div className={local.uploadEmpty}>
            <span className={local.fileIcon}><CloudUpload size={25} aria-hidden="true" /></span>
            <strong>Drop a file here</strong>
            <span>Files stay on this device</span>
            <button ref={chooseButton} type="button" className={styles.button} onClick={() => input.current?.click()}>Choose file</button>
          </div>
        )}
      </div>
    </Scene>
  );
}

const commands = [
  { label: 'Start progress', detail: 'Move task to In progress', status: 'In progress', icon: CirclePlay },
  { label: 'Mark complete', detail: 'Finish this task', status: 'Complete', icon: CheckCircle2 },
  { label: 'Return to triage', detail: 'Send task back for review', status: 'In triage', icon: Flag },
];

export function CommandSearch() {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [taskStatus, setTaskStatus] = useState('In triage');
  const filter = query.trim().toLowerCase();
  const matching = commands.filter(({ label, detail }) => `${label} ${detail}`.toLowerCase().includes(filter));
  const statusTone = taskStatus === 'Complete' ? 'success' : taskStatus === 'In progress' ? 'info' : undefined;

  return (
    <Scene title="Command search">
      <form className={local.commandWindow} onSubmit={event => {
        event.preventDefault();
        if (matching[activeIndex]) setTaskStatus(matching[activeIndex].status);
      }}>
        <div className={local.searchField}>
          <Search size={17} aria-hidden="true" />
          <input type="search" value={query} aria-label="Filter commands" placeholder="Find a task action…" onChange={event => {
            setQuery(event.currentTarget.value);
            setActiveIndex(0);
          }} onKeyDown={event => {
            if (event.key === 'Escape' && query) {
              event.preventDefault();
              setQuery('');
              setActiveIndex(0);
            }
            if (!matching.length || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
            event.preventDefault();
            const direction = event.key === 'ArrowDown' ? 1 : -1;
            setActiveIndex(index => (index + direction + matching.length) % matching.length);
          }} />
          {query && <kbd>Esc</kbd>}
        </div>
        <div className={local.commandList}>
          {matching.length ? matching.map(({ label, detail, status, icon: Icon }, index) => (
            <button className={local.command} data-active={index === activeIndex || undefined} type="button" key={status} onClick={() => {
              setActiveIndex(index);
              setTaskStatus(status);
            }}>
              <Icon size={16} aria-hidden="true" />
              <span><strong>{label}</strong><small>{detail}</small></span>
              {index === activeIndex && <kbd aria-hidden="true"><CornerDownLeft size={12} /></kbd>}
            </button>
          )) : <p className={local.commandEmpty} role="status">No matching actions.</p>}
        </div>
        <div className={local.commandFooter}>
          <span className={local.commandState} data-tone={statusTone} role="status"><span aria-hidden="true" />{taskStatus}</span>
          <span className={local.commandHints} aria-hidden="true"><kbd><ArrowUp size={10} /></kbd><kbd><ArrowDown size={10} /></kbd> Navigate</span>
        </div>
      </form>
    </Scene>
  );
}

const minutesUsed = 742;
const availableLimits = [600, 1000, 1400, 2000];

export function UsageLimits() {
  const limitId = useId();
  const [limit, setLimit] = useState(1000);
  const remaining = limit - minutesUsed;
  const percentage = Math.round(minutesUsed / limit * 100);

  return (
    <Scene title="Usage limits" compact>
      <div className={local.usageBody}>
        <div className={local.usageReading}>
          <div className={local.usageMeter} aria-hidden="true" data-over={remaining < 0 || undefined} style={{ '--meter-amount': `${Math.min(minutesUsed / limit * 100, 100)}%` } as CSSProperties}>
            <strong>{percentage}%</strong>
          </div>
          <div className={local.usageDetails}>
            <strong>Build minutes</strong>
            <span>{minutesUsed} of {limit.toLocaleString('en-US')} min used</span>
            <span className={local.remainder} data-over={remaining < 0 || undefined} role="status">{Math.abs(remaining)} min {remaining < 0 ? 'over limit' : 'remaining'}</span>
          </div>
          <progress className={local.visuallyHidden} max={limit} value={Math.min(minutesUsed, limit)} aria-label={`${minutesUsed} out of ${limit} build minutes used`} />
        </div>
        <div className={local.usageFooter}>
          <label className={styles.label} htmlFor={limitId}>Monthly limit</label>
          <select id={limitId} className={styles.select} value={limit} onChange={event => setLimit(Number(event.currentTarget.value))}>
            {availableLimits.map(value => <option value={value} key={value}>{value.toLocaleString('en-US')} min</option>)}
          </select>
        </div>
      </div>
    </Scene>
  );
}

export function CommentComposer() {
  const [draft, setDraft] = useState('');
  const [comments, setComments] = useState([{ initials: 'JL', author: 'Jordan Lee', time: '12 min ago', text: 'The release notes are ready for review.' }]);
  const discussion = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (discussion.current) discussion.current.scrollTop = discussion.current.scrollHeight;
  }, [comments]);

  return (
    <Scene title="Comment composer">
      <form className={local.commentBody} onSubmit={event => {
        event.preventDefault();
        const text = draft.trim();
        if (!text) return;
        setComments(current => [...current, { initials: 'Y', author: 'You', time: 'Now', text }]);
        setDraft('');
        field.current?.focus();
      }}>
        <div ref={discussion} className={local.commentThread} role="log" aria-label="Discussion" tabIndex={comments.length > 1 ? 0 : -1}>
          {comments.map(({ initials, author, time, text }, index) => (
            <div className={local.comment} key={index}>
              <span className={local.commentAvatar} data-self={author === 'You' || undefined} aria-hidden="true">{initials}</span>
              <div className={local.commentCopy}>
                <div><strong>{author}</strong><span>{time}</span></div>
                <p>{text}</p>
              </div>
            </div>
          ))}
        </div>
        <div className={local.commentInput}>
          <textarea ref={field} rows={2} maxLength={280} aria-label="Write a comment" placeholder="Write a comment…" value={draft} onChange={event => setDraft(event.currentTarget.value)} />
          <div className={local.commentActions}>
            {draft && <span aria-live="off">{draft.length} / 280</span>}
            <button className={styles.button} type="submit" disabled={!draft.trim()}><Send size={13} aria-hidden="true" />Post</button>
          </div>
        </div>
      </form>
    </Scene>
  );
}

const initialMessages = [
  { id: 'deploy', title: 'Production build complete', subtitle: 'Deployments', time: 'Now', tone: 'success', icon: CheckCircle2, read: false },
  { id: 'invoice', title: 'November invoice ready', subtitle: 'Billing', time: '1 hour ago', tone: 'neutral', icon: ReceiptText, read: false },
  { id: 'comment', title: 'Comment on the launch plan', subtitle: 'Projects', time: 'Yesterday', tone: 'info', icon: MessageSquare, read: true },
];

export function Inbox() {
  const [messages, setMessages] = useState(initialMessages);
  const [view, setView] = useState<'all' | 'unread'>('all');
  const unreadFilter = useRef<HTMLButtonElement>(null);
  const unread = messages.filter(message => !message.read).length;
  const visible = view === 'all' ? messages : messages.filter(message => !message.read);

  return (
    <Scene title="Inbox">
      <div className={local.inboxBody}>
        <div className={local.inboxTopline}>
          <div className={local.inboxTabs} role="group" aria-label="Filter inbox">
            <button type="button" aria-pressed={view === 'all'} onClick={() => setView('all')}>All activity</button>
            <button ref={unreadFilter} type="button" aria-pressed={view === 'unread'} onClick={() => setView('unread')}>Unread</button>
          </div>
          <span className={local.unreadCount} role="status">{unread} unread</span>
        </div>
        {visible.length ? (
          <ul className={local.messages}>
            {visible.map(({ id, title, subtitle, time, tone, icon: Icon, read }) => (
              <li key={id} data-read={read || undefined}>
                <span className={local.inboxMark} data-tone={tone}><Icon size={17} aria-hidden="true" /></span>
                <div className={local.messageCopy}>
                  <strong>{title}</strong>
                  <span>{subtitle}</span>
                </div>
                <span className={local.messageTime}>{time}</span>
                <button type="button" className={styles.iconButton} aria-label={`Mark ${title} as ${read ? 'unread' : 'read'}`} onClick={() => {
                  setMessages(current => current.map(item => item.id === id ? { ...item, read: !item.read } : item));
                  if (view === 'unread') unreadFilter.current?.focus();
                }}>
                  {read ? <MailOpen size={16} aria-hidden="true" /> : <Mail size={16} aria-hidden="true" />}
                </button>
              </li>
            ))}
          </ul>
        ) : <p className={local.inboxEmpty}><InboxIcon size={18} aria-hidden="true" />You’re all caught up.</p>}
      </div>
    </Scene>
  );
}

export function IntegrationConnection() {
  const channelId = useId();
  const [connected, setConnected] = useState(false);
  const [channel, setChannel] = useState('#deployments');

  return (
    <Scene title="Integration connection">
      <div className={local.integrationBody}>
        <div className={local.integrationMain}>
          <span className={local.integrationIcon}><Plug size={23} aria-hidden="true" /></span>
          <div className={local.integrationCopy}>
            <strong>Slack</strong>
            <span>Send build alerts to a workspace channel.</span>
          </div>
          <button type="button" className={connected ? styles.outlineButton : styles.button} onClick={() => setConnected(value => !value)}>{connected ? 'Disconnect' : 'Connect'}</button>
        </div>
        <div className={local.integrationChannel}>
          <label className={styles.label} htmlFor={channelId}>Alert channel</label>
          <select id={channelId} className={styles.select} value={channel} disabled={!connected} onChange={event => setChannel(event.currentTarget.value)}>
            <option>#deployments</option>
            <option>#operations</option>
            <option>#build-alerts</option>
          </select>
        </div>
        <div className={local.integrationFooter}>
          <span className={local.connectionStatus} data-connected={connected || undefined} role="status"><span aria-hidden="true" />{connected ? 'Connected' : 'Disconnected'}</span>
          <span>Simulated connection</span>
        </div>
      </div>
    </Scene>
  );
}
