const MIDGAME_GAP_MS = 180000;
const AD_FAILSAFE_MS = 60000;

function once(fn) {
  let called = false;
  return (...args) => {
    if (called) return;
    called = true;
    if (fn) fn(...args);
  };
}

export function createPlatform(win, opts = {}) {
  const timeoutMs = opts.timeoutMs ?? 3000;
  const now = opts.now || (() => Date.now());
  const adFailsafeMs = opts.adFailsafeMs ?? AD_FAILSAFE_MS;
  const sdk = (win && win.CrazyGames && win.CrazyGames.SDK) || null;
  let env = 'none';
  let playing = false;
  let lastMidgame = -Infinity;
  let adBusy = false;
  let initP = null;

  const active = () => env === 'crazygames' || env === 'local';

  function init() {
    return initP || (initP = doInit());
  }

  async function doInit() {
    if (!sdk) {
      env = 'none';
      return env;
    }
    let timer = null;
    try {
      const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('timeout')), timeoutMs);
      });
      await Promise.race([Promise.resolve().then(() => sdk.init()), timeout]);
      env = sdk.environment || 'none';
    } catch (e) {
      env = 'none';
    } finally {
      clearTimeout(timer);
    }
    if (active()) {
      try {
        sdk.game.loadingStart();
      } catch (e) {
        // ignore SDK errors
      }
    }
    return env;
  }

  function locale() {
    if (!active()) return null;
    try {
      const loc = sdk.user && sdk.user.systemInfo && sdk.user.systemInfo.locale;
      return typeof loc === 'string' && loc ? loc : null;
    } catch (e) {
      return null;
    }
  }

  function gameplayStart() {
    if (!active() || playing) return;
    playing = true;
    try {
      sdk.game.gameplayStart();
    } catch (e) {
      // ignore SDK errors
    }
  }

  function gameplayStop() {
    if (!active() || !playing) return;
    playing = false;
    try {
      sdk.game.gameplayStop();
    } catch (e) {
      // ignore SDK errors
    }
  }

  function loadingStop() {
    if (!active()) return;
    try {
      sdk.game.loadingStop();
    } catch (e) {
      // ignore SDK errors
    }
  }

  function canRewarded() {
    return active();
  }

  function rewarded({ onStart, onReward, onDone } = {}) {
    let settled = false;
    let mine = false;
    let failsafe = null;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      clearTimeout(failsafe);
      if (mine) adBusy = false;
      try {
        if (ok && onReward) onReward();
      } finally {
        if (onDone) onDone(ok);
      }
    };
    if (!active() || adBusy) {
      finish(false);
      return;
    }
    adBusy = true;
    mine = true;
    try {
      sdk.ad.requestAd('rewarded', {
        adStarted: () => {
          if (!settled && onStart) onStart();
        },
        adFinished: () => finish(true),
        adError: () => finish(false),
      });
      // Failsafe: if the SDK never calls back, give the game back to the player.
      if (!settled) failsafe = setTimeout(() => finish(false), adFailsafeMs);
    } catch (e) {
      finish(false);
    }
  }

  function midgame(arg = {}) {
    const { onStart, onDone } = typeof arg === 'function' ? { onDone: arg } : arg;
    let doneCalled = false;
    let failsafe = null;
    const done = once(onDone);
    if (!active() || adBusy || now() - lastMidgame < MIDGAME_GAP_MS) {
      done();
      return;
    }
    const end = () => {
      if (doneCalled) return;
      doneCalled = true;
      clearTimeout(failsafe);
      adBusy = false;
      lastMidgame = now();
      done();
    };
    lastMidgame = now();
    adBusy = true;
    try {
      sdk.ad.requestAd('midgame', {
        adStarted: () => {
          if (!doneCalled && onStart) onStart();
        },
        adFinished: end,
        adError: end,
      });
      if (!doneCalled) failsafe = setTimeout(end, adFailsafeMs);
    } catch (e) {
      end();
    }
  }

  return {
    init,
    get env() {
      return env;
    },
    locale,
    gameplayStart,
    gameplayStop,
    loadingStop,
    canRewarded,
    rewarded,
    midgame,
  };
}
