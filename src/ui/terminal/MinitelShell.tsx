import { useEffect, useRef, type ReactElement, type ReactNode, type RefObject } from 'react';
import { CHANNELS } from '../../modem';
import { useTr } from '../i18n';

/** CSS variable holding the height the CRT may take so that the whole terminal fits the window. */
export const CRT_MAX_HEIGHT_VAR = '--nm-crt-max-h';

/**
 * Height left for the CRT so that the terminal ends at the bottom of the window: the window
 * height minus what sits above the terminal frame, the frame's own chrome (brow, bezel, chin,
 * input bar, keypad...) and the page's bottom padding. Pure, for tests.
 */
export function availableCrtHeight(m: {
  windowHeight: number;
  frameTop: number;
  frameHeight: number;
  crtHeight: number;
  bottomPadding: number;
}): number {
  const chrome = m.frameHeight - m.crtHeight;
  return Math.max(0, Math.floor(m.windowHeight - m.frameTop - chrome - m.bottomPadding));
}

/**
 * Keeps CRT_MAX_HEIGHT_VAR up to date on the shell: the controls under the screen change with
 * the session (input bar, postcard, broadcast panel...), so a fixed reserve cannot fit them all.
 */
function useFitCrtToWindow(shellRef: RefObject<HTMLElement>): void {
  useEffect(() => {
    const shell = shellRef.current;
    if (!shell || typeof window === 'undefined') return;
    const frame = shell.querySelector<HTMLElement>('.nm-shell-frame');
    if (!frame) return;
    let last = -1;
    const update = (): void => {
      const crt = frame.querySelector<HTMLElement>('.nm-crt-viewport');
      if (!crt) return;
      const app = shell.closest<HTMLElement>('.nm-app');
      const bottomPadding = app ? Number.parseFloat(getComputedStyle(app).paddingBottom) || 0 : 0;
      const next = availableCrtHeight({
        windowHeight: window.innerHeight,
        frameTop: frame.getBoundingClientRect().top + window.scrollY,
        frameHeight: frame.getBoundingClientRect().height,
        crtHeight: crt.getBoundingClientRect().height,
        bottomPadding,
      });
      // Changing the CRT size changes the frame height by the same amount, so the next
      // measurement gives the same value: no resize loop.
      if (Math.abs(next - last) < 1) return;
      last = next;
      shell.style.setProperty(CRT_MAX_HEIGHT_VAR, `${next}px`);
    };
    update();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    observer?.observe(frame);
    observer?.observe(document.documentElement);
    window.addEventListener('resize', update);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [shellRef]);
}

export interface MinitelShellProps {
  online: boolean;
  statusLabel?: string;
  chinControls?: ReactNode;
  children: ReactNode;
  footerSlot?: ReactNode;
}

/**
 * Original 1980s-inspired desktop Videotex terminal casing (SVG ventilation brow,
 * moulded beige housing, dark recessed CRT hood, and pilot indicator).
 * Contains zero third-party logos or trademarks (Requirement 9.1).
 */
export function MinitelShell({
  online,
  statusLabel,
  chinControls,
  children,
  footerSlot,
}: MinitelShellProps): ReactElement {
  const tr = useTr();
  const label =
    statusLabel ??
    (online
      ? tr(
          `En ligne · ${CHANNELS.forward.baud} / ${CHANNELS.backward.baud} bd`,
          `Online · ${CHANNELS.forward.baud} / ${CHANNELS.backward.baud} bd`,
        )
      : tr('Veille', 'Standby'));
  const shellRef = useRef<HTMLElement>(null);
  useFitCrtToWindow(shellRef);

  return (
    <section
      ref={shellRef}
      id="nm-terminal-main"
      tabIndex={-1}
      className="nm-shell"
      aria-label={tr('Terminal NeoMinitel', 'NeoMinitel terminal')}
    >
      <div className="nm-shell-frame">
        {/* Original SVG top brow with cooling louvres and bevelled industrial ridge */}
        <svg
          className="nm-shell-svg-decor"
          viewBox="0 0 680 16"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <rect x="0" y="1" width="680" height="14" rx="4" fill="#BFB49F" />
          <line x1="12" y1="3" x2="668" y2="3" stroke="#D9D0BE" strokeWidth="1" />
          {Array.from({ length: 18 }, (_, i) => {
            const x = 32 + i * 22;
            return (
              <rect
                key={x}
                x={x}
                y="5"
                width="12"
                height="6"
                rx="1.5"
                fill="#857A67"
              />
            );
          })}
          <rect x="544" y="5" width="108" height="6" rx="1.5" fill="#ABA08B" />
        </svg>

        <div className="nm-shell-bezel">{children}</div>

        <div className="nm-shell-chin">
          <div className="nm-shell-chin-left">
            <span className="nm-shell-badge">NeoMinitel</span>
            <span className="nm-shell-pilot">
              <span
                className="nm-pilot-dot"
                data-online={online ? 'true' : 'false'}
                aria-hidden="true"
              />
              {label}
            </span>
          </div>
          {chinControls && (
            <div className="nm-shell-chin-controls">{chinControls}</div>
          )}
        </div>

        {footerSlot}
      </div>
    </section>
  );
}
