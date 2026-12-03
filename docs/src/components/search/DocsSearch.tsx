"use client";

import { BookOpen, CornerDownLeft, Hash, Search, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type KeyboardEvent, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  defaultSearchVersion,
  loadSearchIndex,
  searchEntries,
  searchVersionForPath,
  searchVersions,
} from "./search-index";
import styles from "./DocsSearch.module.css";

type SearchIndex = Awaited<ReturnType<typeof loadSearchIndex>>;
type SearchState = { version: string; index?: SearchIndex; failed?: boolean };

export default function DocsSearch() {
  const pathname = usePathname();
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultLinks = useRef<Array<HTMLAnchorElement | null>>([]);
  const [open, setOpen] = useState(false);
  const [linkedVersion, setLinkedVersion] = useState<string>();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [state, setState] = useState<SearchState>();
  const [attempt, setAttempt] = useState(0);
  const [modifier, setModifier] = useState("⌘");

  const isSearchPage = pathname?.replace(/\/$/, "") === "/search";
  const version = (isSearchPage ? linkedVersion : undefined) ?? searchVersionForPath(pathname ?? "");
  const loaded = state?.version === version ? state.index : undefined;
  const failed = state?.version === version && state.failed;
  const hasQuery = /[\p{L}\p{N}]/u.test(query);
  const results = useMemo(
    () => open && loaded && hasQuery ? searchEntries(loaded, query) : [],
    [open, loaded, hasQuery, query],
  );
  const selected = results.length ? Math.min(active, results.length - 1) : 0;

  useEffect(() => {
    setModifier(/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl");
  }, []);

  useEffect(() => {
    function onShortcut(event: globalThis.KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k" && !event.altKey) {
        event.preventDefault();
        setActive(0);
        setOpen((wasOpen) => !wasOpen);
      }
    }
    function openSearch() {
      setActive(0);
      setOpen(true);
    }

    window.addEventListener("keydown", onShortcut);
    window.addEventListener("colore:open-search", openSearch);
    return () => {
      window.removeEventListener("keydown", onShortcut);
      window.removeEventListener("colore:open-search", openSearch);
    };
  }, []);

  useEffect(() => {
    if (!isSearchPage) return;
    const params = new URLSearchParams(window.location.search);
    const versionParam = params.get("version")?.split("/").filter(Boolean).at(-1);
    setLinkedVersion(searchVersions.find(({ id, segment, aliases }) =>
      id === versionParam || segment === versionParam || Boolean(versionParam && aliases?.includes(versionParam))
    )?.id);
    setQuery((params.get("q") ?? "").slice(0, 100));
    setActive(0);
    setOpen(true);
  }, [isSearchPage]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && dialog && !dialog.open) {
      dialog.showModal();
      inputRef.current?.focus();
    } else if (!open && dialog?.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let current = true;
    loadSearchIndex(version).then(
      (index) => { if (current) setState({ version, index }); },
      () => { if (current) setState({ version, failed: true }); },
    );
    return () => { current = false; };
  }, [attempt, open, version]);

  function selectResult(event: KeyboardEvent<HTMLInputElement>) {
    if (!results.length) return;
    if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      event.preventDefault();
      resultLinks.current[selected]?.click();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      const next = (selected + direction + results.length) % results.length;
      setActive(next);
      resultLinks.current[next]?.scrollIntoView({ block: "nearest" });
    }
  }

  return (
    <>
      <button
        type="button"
        className={styles.trigger}
        aria-label="Search documentation"
        aria-haspopup="dialog"
        aria-keyshortcuts="Meta+K Control+K"
        onClick={() => {
          setActive(0);
          setOpen(true);
        }}
      >
        <Search size={17} aria-hidden="true" />
        <span>Search<span className={styles.triggerSuffix}> docs</span></span>
        <kbd className={styles.triggerKey}>{modifier} K</kbd>
      </button>

      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-labelledby={`${id}-title`}
        onClose={() => setOpen(false)}
        onCancel={(event) => { event.preventDefault(); setOpen(false); }}
        onClick={(event) => { if (event.target === event.currentTarget) setOpen(false); }}
        onKeyDown={(event) => {
          if (event.key === "Escape" && !event.nativeEvent.isComposing) {
            event.preventDefault();
            setOpen(false);
          }
        }}
      >
        <div className={styles.panel}>
          <h2 id={`${id}-title`} className={styles.visuallyHidden}>Search documentation</h2>
          <div className={styles.inputRow}>
            <Search size={20} aria-hidden="true" />
            <input
              ref={inputRef}
              id={`${id}-input`}
              type="search"
              role="combobox"
              spellCheck={false}
              autoComplete="off"
              autoCorrect="off"
              maxLength={100}
              placeholder="Search documentation…"
              aria-label="Search documentation"
              aria-autocomplete="list"
              aria-expanded={results.length > 0}
              aria-controls={results.length ? `${id}-results` : undefined}
              aria-activedescendant={results.length ? `${id}-option-${selected}` : undefined}
              value={query}
              onChange={(event) => { setQuery(event.target.value); setActive(0); }}
              onKeyDown={selectResult}
            />
            <button type="button" className={styles.close} aria-label="Close search" onClick={() => setOpen(false)}>
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          {results.length ? (
            <ul id={`${id}-results`} role="listbox" aria-label="Search results" className={`${styles.results} scrollbar`}>
              {results.map(({ url, title, heading, excerpt }, i) => {
                const Icon = heading ? Hash : BookOpen;
                return (
                  <li key={url} role="presentation">
                    <Link
                      ref={(element) => { resultLinks.current[i] = element; }}
                      href={url}
                      prefetch={false}
                      role="option"
                      id={`${id}-option-${i}`}
                      aria-selected={i === selected}
                      tabIndex={-1}
                      className={styles.result}
                      onPointerMove={(event) => { if (event.pointerType === "mouse") setActive(i); }}
                      onClick={() => setOpen(false)}
                    >
                      <Icon className={styles.resultIcon} size={17} aria-hidden="true" />
                      <span className={styles.resultCopy}>
                        <strong>{heading || title}</strong>
                        {heading ? <span className={styles.resultMeta}>{title}</span> : null}
                        {excerpt ? <span className={styles.excerpt}>{excerpt}</span> : null}
                      </span>
                      {i === selected && <CornerDownLeft className={styles.enter} size={15} aria-hidden="true" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className={styles.empty} role="status">
              {failed ? (
                <>
                  <span>Search is temporarily unavailable.</span>
                  <button
                    type="button"
                    className={styles.example}
                    onClick={() => { setState(undefined); setAttempt((value) => value + 1); }}
                  >
                    Try again
                  </button>
                </>
              ) : hasQuery ? loaded ? `No results for “${query.trim()}”.` : "Loading search…" : (
                <>
                  <span>Find a function or jump to a section.</span>
                  <div className={styles.examples}>
                    {(version === defaultSearchVersion ? ["generateSystem", "ensureContrast", "OKLCH"] : ["hexToRgb", "Installation"]).map((term) => (
                      <button
                        className={styles.example}
                        type="button"
                        key={term}
                        onClick={() => { setQuery(term); setActive(0); inputRef.current?.focus(); }}
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          <div className={styles.hints} aria-hidden="true">
            <span><kbd>↑</kbd> <kbd>↓</kbd> Browse</span>
            <span><kbd>↵</kbd> Open</span>
            <span><kbd>Esc</kbd> Close</span>
          </div>
        </div>
      </dialog>
    </>
  );
}
