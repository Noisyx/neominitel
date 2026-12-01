import { useEffect, useRef, type ReactElement, type ReactNode, type RefObject } from 'react';
import { CHANNELS } from '../../modem';
import { useTr } from '../i18n';

/** CSS variable holding the height the CRT may take so that the whole terminal fits the window. */
export const CRT_MAX_HEIGHT_VAR = '--nm-crt-max-h';

/**
 * Height left for the CRT so that the whole terminal (frame, chin, keypad, input bar) ends at
 * the bottom of the window: the window height minus what sits above the terminal, the terminal's
 * own chrome around the tube and the page's bottom padding. Pure, for tests.
 */
export function availableCrtHeight(m: {
  windowHeight: number;
  shellTop: number;
  shellHeight: number;
  crtHeight: number;
  bottomPadding: number;
}): number {
  const chrome = m.shellHeight - m.crtHeight;
  return Math.max(0, Math.floor(m.windowHeight - m.shellTop - chrome - m.bottomPadding));
}

/** Room left under the measured budget so a rounded device pixel cannot open a scrollbar. */
const CRT_FIT_SLACK_PX = 2;

/**
 * Keeps CRT_MAX_HEIGHT_VAR up to date on the shell: the controls under the screen change with
 * the session (input bar, postcard, broadcast panel...), so a fixed reserve cannot fit them all.
 *
 * A single measure is not enough. Shrinking the tube narrows the shell, and on a shorter or
 * narrower window the chin then wraps and the bar that appears at Connexion grows the chrome
 * the first measure did not include. Follow-up frames may only shrink, so that wrap cannot
 * bounce the tube back to a size that scrolls.
 */
function useFitCrtToWindow(shellRef: RefObject<HTMLElement>): void {
  useEffect(() => {
    const shell = shellRef.current;
    if (!shell || typeof window === 'undefined') return;
    let last = -1;
    let raf = 0;
    let disposed = false;

    const measure = (): number | null => {
      const crt = shell.querySelector<HTMLElement>('.nm-crt-viewport');
      if (!crt) return null;
      const app = shell.closest<HTMLElement>('.nm-app');
      const bottomPadding = app ? Number.parseFloat(getComputedStyle(app).paddingBottom) || 0 : 0;
      // Fit the smaller viewport. On a phone, visualViewport is the visible area while the
      // browser chrome is open; sizing to the taller layout viewport is what scrolled there.
      const layoutHeight = document.documentElement.clientHeight || window.innerHeight;
      const visualHeight = window.visualViewport?.height ?? layoutHeight;
      // The shell section carries the frame AND the keypad below it, so its bounds reserve
      // room for every control, not only the casing.
      const shellBox = shell.getBoundingClientRect();
      return availableCrtHeight({
        windowHeight: Math.min(layoutHeight, visualHeight),
        shellTop: shellBox.top + window.scrollY,
        shellHeight: shellBox.height,
        crtHeight: crt.getBoundingClientRect().height,
        bottomPadding,
      });
    };

    const apply = (allowGrow: boolean): void => {
      const next = measure();
      if (next === null) return;
      if (!allowGrow && last >= 0 && next > last) return;
      if (Math.abs(next - last) < 1) return;
      last = next;
      shell.style.setProperty(CRT_MAX_HEIGHT_VAR, `${Math.max(0, next - CRT_FIT_SLACK_PX)}px`);
    };

    // allowGrow is true for a real viewport or DOM change. The resize that follows our own
    // write may only shrink: growing again is what bounced the tube around the chin's wrap
    // point and left it too tall.
    const settle = (allowGrow: boolean): void => {
      cancelAnimationFrame(raf);
      let frames = 0;
      const step = (): void => {
        apply(frames === 0 ? allowGrow : false);
        if (frames >= 4) return;
        frames += 1;
        raf = requestAnimationFrame(step);
      };
      step();
    };

    settle(true);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => settle(false)) : null;
    observer?.observe(shell);
    const app = shell.closest<HTMLElement>('.nm-app');
    if (app) observer?.observe(app);
    const mutations =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => settle(true))
        : null;
    mutations?.observe(shell, { childList: true, subtree: true });
    const onViewport = (): void => settle(true);
    window.addEventListener('resize', onViewport);
    window.visualViewport?.addEventListener('resize', onViewport);
    void document.fonts?.ready.then(() => {
      if (!disposed) onViewport();
    });
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      observer?.disconnect();
      mutations?.disconnect();
      window.removeEventListener('resize', onViewport);
      window.visualViewport?.removeEventListener('resize', onViewport);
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
