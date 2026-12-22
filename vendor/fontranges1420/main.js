// 14.20 fontRanges WebKit chain entry for WebKit Autoloader.
// Loads the vendored chain relative to the AppCache page and requests the
// target payload through elfldr's loopback HTTP URI interface.
(function () {
  'use strict';

  var BASE = 'vendor/fontranges1420/';
  var LOAD_TIMEOUT_MS = 15000;
  var scrollPending = false;

  function consoleEl() {
    return document.getElementById('console');
  }

  function writeLine(text, kind) {
    var out = consoleEl();
    if (!out) return;
    var lines = String(text).split('\n');
    for (var i = 0; i < lines.length; i++) {
      var raw = lines[i];
      var line = document.createElement('div');
      var mark = kind;
      if (!mark) {
        if (raw.indexOf('[-]') === 0) mark = 'error';
        else if (raw.indexOf('[+]') === 0) mark = 'success';
        else if (raw.indexOf('[!]') === 0) mark = 'warn';
        else mark = 'star';
      }
      line.className = 'log-line log-' + mark;
      line.textContent = raw;
      out.appendChild(line);
    }
    while (out.childNodes.length > 200) out.removeChild(out.firstChild);
    out.scrollTop = out.scrollHeight;
    var scroller = out.parentNode;
    if (scroller && typeof scroller.scrollTop === 'number') {
      scroller.scrollTop = scroller.scrollHeight;
      if (!scrollPending && typeof requestAnimationFrame === 'function') {
        scrollPending = true;
        requestAnimationFrame(function () {
          scrollPending = false;
          var now = consoleEl();
          var wrap = now && now.parentNode;
          if (wrap) wrap.scrollTop = wrap.scrollHeight;
        });
      }
    }
    if (document.body && typeof window.scrollTo === 'function') {
      window.scrollTo(0, document.body.scrollHeight);
    }
  }

  // The shared presentation script observes #console log-line elements.
  window.writeLog = function (message, type) {
    var kind = type === 'error' ? 'error' : (type === 'warn' ? 'warn' : (type === 'success' ? 'success' : null));
    writeLine(message, kind);
  };

  function reportError(message) {
    try {
      if (typeof logger !== 'undefined' && logger && typeof logger.error === 'function') {
        logger.error(message);
        return;
      }
    } catch (ignore) {}
    window.writeLog('[-] ' + message, 'error');
  }

  window.addEventListener('error', function (event) {
    var message = event.message || 'unknown error';
    if (event.filename) message += ' at ' + event.filename + ':' + event.lineno + ':' + event.colno;
    reportError(message);
  });
  window.addEventListener('unhandledrejection', function (event) {
    var reason = event.reason;
    reportError(reason && (reason.stack || reason.message) ? (reason.stack || reason.message) : String(reason));
  });

  function load_script(src) {
    return new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      var timer = setTimeout(function () {
        cleanup();
        reject(new Error('Timeout loading script: ' + src));
      }, LOAD_TIMEOUT_MS);

      function cleanup() {
        clearTimeout(timer);
        script.onload = null;
        script.onerror = null;
        script.remove();
      }

      script.src = src;
      script.onload = function () { cleanup(); resolve(); };
      script.onerror = function () { cleanup(); reject(new Error('Failed to load script: ' + src)); };
      document.head.appendChild(script);
    });
  }

  async function main() {
    await load_script(BASE + 'src/core.js');
    logger.init();
    version.init();
    var hud = document.getElementById('hud-fw');
    if (hud) hud.textContent = 'FW ' + FW_VERSION;
    var buildVersion = (window.WKAL_PAGE && window.WKAL_PAGE.version) ? window.WKAL_PAGE.version : 'dev';
    logger.info('WebKit Autoloader ' + buildVersion + ' — starting PS5 ' + FW_VERSION + ' fontRanges chain...');

    if (version.console !== 5) throw new Error('Unsupported console ' + version.console);
    if (FW_VERSION !== '14.20') {
      throw new Error('Unsupported firmware ' + FW_VERSION + '; this bundle supports PS5 firmware 14.20 only');
    }

    await load_script(BASE + 'src/firmware/offsets/' + FW_VERSION + '.js');
    if (typeof OFFSETS === 'undefined' || OFFSETS.firmware !== FW_VERSION) {
      throw new Error('Offsets do not match firmware ' + FW_VERSION);
    }
    await load_script(BASE + 'src/firmware/calibration/' + FW_VERSION + '.js');
    if (typeof GEOMETRY === 'undefined' || GEOMETRY.firmware !== FW_VERSION) {
      throw new Error('Calibration does not match firmware ' + FW_VERSION);
    }
    await load_script(BASE + 'src/firmware/impl.js');
    await load_script(BASE + 'src/webkit/arw.js');

    await load_script(BASE + 'src/native/boot.fast.js');
    await load_script(BASE + 'src/native/rop.js');
    await load_script(BASE + 'src/native/call.js');
    await load_script(BASE + 'src/native/arena.js');
    await load_script(BASE + 'src/userland.js');
    await load_script(BASE + 'src/webkit/fontranges-entry.js');

    var result = await fontranges_main();
    if (!result.ok) {
      logger.error('verdict: ' + result.verdict);
      return;
    }
    logger.info('pid = ' + result.verdict);
  }

  main().catch(function (error) {
    reportError((error && error.stack) || String(error));
  });
}());
