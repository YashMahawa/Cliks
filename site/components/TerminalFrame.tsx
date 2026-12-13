import type { Frame } from "../lib/tui-frames";

const PEER_RE = /([◆○◎]) (Mira|Jules|Ken|Ava|Rio|Sam|Noor|Pixel|Otter|Juniper)/g;
// Emoji are two cells wide in a terminal but not in a browser font; pin them to 2ch.
const EMOJI_RE = /(\p{Extended_Pictographic}️?)/u;

function splitEmoji(text: string, keyBase: string) {
  const parts = text.split(EMOJI_RE);
  if (parts.length === 1) return text;
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <span key={`${keyBase}-e${i}`} className="tui-wide" aria-hidden>
        {part}
      </span>
    ) : (
      part
    )
  );
}

function renderText(text: string, keyBase: string, livePeers: boolean) {
  if (!livePeers) return splitEmoji(text, keyBase);
  const out: React.ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(PEER_RE)) {
    const at = match.index ?? 0;
    if (at > last) out.push(text.slice(last, at));
    const [, glyph, name] = match;
    out.push(
      <span
        key={`${keyBase}-${name}`}
        className="tui-peer"
        data-peer={name}
        data-on={glyph === "◆" ? "" : undefined}
      >
        <span className="tui-glyph" aria-hidden />
        {` ${name}`}
      </span>
    );
    last = at + match[0].length;
  }
  if (last < text.length) out.push(splitEmoji(text.slice(last), `${keyBase}-t`));
  return out;
}

/**
 * A real Cliks TUI frame as live HTML text. With `livePeers`, peer labels on the
 * spatial desk become hooks that a parent can light (◆ typing, ○ idle) the same
 * way the terminal does.
 */
export function TerminalFrame({
  frame,
  cols,
  livePeers = false,
  className = "",
  label,
}: {
  frame: Frame;
  cols: number;
  livePeers?: boolean;
  className?: string;
  label: string;
}) {
  return (
    <div className={`tui-box ${className}`} style={{ ["--cols" as string]: cols }}>
      <pre className="tui" role="img" aria-label={label}>
        {frame.map((line, y) => (
          <span key={y} className="tui-line">
            {line.map(([text, fg, bg, bold], i) => {
              const key = `${y}-${i}`;
              const typingLine = livePeers && /^\s*\d people typing/.test(text);
              const style: React.CSSProperties = {};
              if (fg) style.color = fg;
              if (bg) style.background = bg;
              if (bold) style.fontWeight = 700;
              if (typingLine) {
                const m = text.match(/^(\s*)(\d)( people typing)(\s*)$/);
                if (m) {
                  return (
                    <span key={key} style={style}>
                      {m[1]}
                      <span data-typing-count>{m[2]}</span>
                      <span data-typing-word>{m[3]}</span>
                      {m[4]}
                    </span>
                  );
                }
              }
              return (
                <span key={key} style={style}>
                  {renderText(text, key, livePeers)}
                </span>
              );
            })}
            {"\n"}
          </span>
        ))}
      </pre>
    </div>
  );
}
