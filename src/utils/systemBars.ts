/**
 * Android draws installed apps behind its own back/home buttons. The CSS asks for their height
 * (--safe-bottom in index.css), but some Chrome versions answer 0. This fills that gap.
 */
const BUTTON_BAR = 48;       // height of Android's three-button bar
const STATUS_BAR_MAX = 60;   // anything taller missing from the viewport means it already stops above the buttons

interface Screen {
    installed: boolean;
    android: boolean;
    reportedInset: number;
    screenHeight: number;
    viewportHeight: number;
}

/** Extra space to leave at the bottom, in px. 0 when the phone reports it or it isn't needed. */
export const missingBottomInset = ({ installed, android, reportedInset, screenHeight, viewportHeight }: Screen): number =>
    installed && android && reportedInset === 0 && screenHeight - viewportHeight < STATUS_BAR_MAX ? BUTTON_BAR : 0;

export const keepClearOfSystemBars = () => {
    if (!/Android/i.test(navigator.userAgent)) return;

    // An invisible element as tall as the height Chrome reports, so changes can be watched.
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;left:0;bottom:0;width:1px;height:env(safe-area-inset-bottom,0px);visibility:hidden;pointer-events:none';
    document.body.append(probe);

    const update = () => {
        const missing = missingBottomInset({
            installed: matchMedia('(display-mode: standalone)').matches,
            android: true,
            reportedInset: probe.offsetHeight,
            screenHeight: screen.height,
            viewportHeight: window.innerHeight,
        });
        document.documentElement.style.setProperty('--missing-inset', `${missing}px`);
    };
    new ResizeObserver(update).observe(probe);
    window.addEventListener('resize', update);
    document.addEventListener('visibilitychange', update);
    update();
};
