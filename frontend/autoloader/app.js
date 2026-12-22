// Presentation only: runs through the standalone builder's awaited --js hook.
// Keep the actual console, payloads and exploit in this document.
(function () {
  'use strict';
  var output = document.getElementById('console');
  if (!output || document.getElementById('loader')) return;

  function element(tag, id, parent, text) {
    var node = document.createElement(tag);
    node.id = id;
    if (text) node.textContent = text;
    parent.appendChild(node);
    return node;
  }

  var loader = element('main', 'loader', document.body);
  var wrapper = element('div', 'logWrapper', loader);
  wrapper.appendChild(output);
  var progress = element('div', 'progressContainer', loader);
  progress.setAttribute('role', 'progressbar');
  progress.setAttribute('aria-valuemin', '0');
  progress.setAttribute('aria-valuemax', '100');
  var bar = element('div', 'progressBar', progress);
  element('div', 'activityBar', progress);
  var label = element('div', 'progressLabel', progress);
  var config = window.WKAL_PAGE || {};
  if (config.version) {
    document.title = 'WebKit Autoloader v' + config.version + ' by PLK' +
      (config.buildTime ? ' (built ' + config.buildTime + ')' : '');
  }
  var footer = element('div', 'footer', document.body);
  element('div', 'buildInfo', footer, 'WebKit Autoloader' +
    (config.version ? ' v' + config.version : '') + ' by PLK' +
    (config.buildTime ? ' (built ' + config.buildTime + ')' : ''));
  var source = element('div', 'sourceInfo', footer, 'This project is free and open source: ');
  var link = element('a', 'sourceLink', source, 'github.com/itsPLK/ps5-webkit-autoloader');
  link.href = 'https://github.com/itsPLK/ps5-webkit-autoloader';

  var percent = 0;
  var finished = false;
  var sent = false;
  function update(next, message, state) {
    percent = Math.max(percent, next);
    bar.style.width = percent + '%';
    label.textContent = message;
    progress.setAttribute('aria-valuenow', String(percent));
    progress.setAttribute('aria-valuetext', message);
    progress.setAttribute('data-state', state || 'running');
  }
  update(0, 'Starting WebKit exploit...');

  function readLine(line) {
    var text = line.textContent || '';
    var error = /(?:^|\s)log-(?:error|minus)(?:\s|$)/.test(line.className);
    var summary = /queue finished: \d+\/\d+ completed, (\d+) failed/.exec(text);
    if (summary) {
      finished = true;
      if (Number(summary[1]) !== 0) update(percent, 'Autoload failed. See the log above.', 'error');
      else update(100, sent ? 'Autoload finished.' : 'Payloads finished.', 'done');
      return;
    }
    if (/queue stopped:/.test(text)) {
      finished = true;
      if (error) update(percent, 'Stopped. See the log above.', 'error');
      else if (/ELF loader is already accepting connections/.test(text))
        update(100, 'ELF loader already running. Nothing to do.', 'done');
      else update(percent, 'Stopped. See the log above.', 'stopped');
      return;
    }
    if (error) {
      update(percent, 'An error occurred. See the log above.', 'error');
      return;
    }
    if (finished) return;
    if (/WebKit ARW memory reader|WebKit stage memory handed|callback graph wired|SROP stage page|SROP context/i.test(text)) {
      update(12, 'Preparing WebKit exploit...');
    } else if (/Shared memory mapped|Victim memory mapped|GPU command submitted|GPU DMA round-trip|\/dev\/gc opened/i.test(text)) {
      update(28, 'GPU and memory primitives ready...');
    } else if (/Growing fd table|fd-table reclaimed|fd-table boundary|Fake fd entry|Kernel pointer leak|ucred pointer|Prison pointer|Fake pipe channel|SIGIO hook|Kernel read\/write channel/i.test(text)) {
      update(42, 'Kernel read/write primitives...');
    } else if (/WebContent proc|WebContent ucred|Fake pipe forged|Current uid|Writing uid=0|uid=0 credentials confirmed|Root access confirmed/i.test(text)) {
      update(55, 'Escalating privileges...');
    } else if (/security_flags/i.test(text)) {
      update(65, 'Debug Settings unlocked...');
    } else if (/page-table leaf|GPU copy mapping|Patching GPU|GPU physical write|GPU write verified/i.test(text)) {
      update(70, 'GPU physical write...');
    } else if (/Inspecting filesystem|Root filesystem vnode|Scanning processes|Swapping root|Testing sandbox|filedesc vnodes swapped/i.test(text)) {
      update(78, 'Escaping sandbox...');
    } else if (/Sandbox escape verified|jitshm RW mapping|Native code copied|Native shellcode|Kernel syscall table|ELF loader smoke|Creating jitshm mapping|jitshm RWX mapping|Payload_args pipes|SDK payload_args/i.test(text)) {
      update(85, 'Preparing ELF loader...');
    } else if (/elfldr loaded|elfldr relocated|ELF loader started/i.test(text)) {
      update(90, 'ELF loader ready...');
    } else if (/Autoload payload loaded/i.test(text)) {
      update(96, 'Loading autoload payload...');
    } else if (/Payload sent to elfldr/i.test(text)) {
      sent = true;
      finished = true;
      update(100, 'Payload handoff sent to elfldr.', 'done');
    } else if (/fontRanges native entry/i.test(text)) {
      update(10, 'Starting WebKit exploit...');
    } else if (/p12fd-free-reclaim|P12FD_GPU_WRITE/i.test(text)) {
      update(70, 'Kernel read/write ready...');
    } else if (/p12esc2-elx-fetch/i.test(text)) {
      update(88, 'Loading ELF loader...');
    } else if (/p12esc2-elx-ret\|out=0/i.test(text)) {
      update(92, 'ELF loader ready...');
    } else if (/p12esc2-payload-fetch/i.test(text)) {
      update(96, 'Loading autoload payload...');
    } else if (/p12esc2-payload-sent\|.*ok=1/i.test(text)) {
      sent = true;
      update(100, 'Autoload payload sent to elfldr.', 'done');
    } else if (/Autoload: requesting/i.test(text)) {
      update(96, 'Loading autoload payload...');
    } else if (/Autoload: request accepted by elfldr/i.test(text)) {
      sent = true;
      update(100, 'Payload handoff sent to elfldr.', 'done');
    } else if (/Autoload: sent \d+ bytes/.test(text)) {
      sent = true;
      update(98, 'Finishing autoload...');
    } else if (/Staging and sending|Autoload: staging/i.test(text)) update(95, 'Loading autoload payload...');
    else if (/Wobkot Relapse completed|Created bin thread|kernel exploit complete, we are root/i.test(text)) update(90, 'ELF loader ready...');
    else if (/Achieved jailbreak|ps9_stage4.*PASS/i.test(text)) update(80, 'Privileges ready...');
    else if (/Achieved (?:unrestricted kernel RW|kernel ARW)|ps8_stage3.*PASS/i.test(text)) update(65, 'Kernel read/write ready...');
    else if (/Wobkot Relapse|===RELAPSE===|kernel exploit starting/i.test(text)) update(40, 'Starting kernel exploit...');
    else if (/Wobkot userland ready|Achieved ROP/i.test(text)) update(30, 'WebKit ready...');
    else if (/Achieved ARW/i.test(text)) update(20, 'Preparing WebKit...');
    else if (/Starting Wobkot userland/i.test(text)) update(10, 'Starting WebKit exploit...');
    else {
      var stage = /\bSTAGE\s*([0-5])\b/i.exec(text);
      if (stage) update(40 + Number(stage[1]) * 10, 'Running kernel exploit...');
    }
  }

  // Observe the native log instead of replacing writeLog or the module APIs.
  // Process only changed lines, including in-place stage updates.
  var observer = new MutationObserver(function (records) {
    var changed = [];
    function remember(node) {
      if (node.nodeType !== 1) node = node.parentNode;
      while (node && node.parentNode !== output) node = node.parentNode;
      if (node && changed.indexOf(node) < 0) changed.push(node);
    }
    records.forEach(function (record) {
      if (record.target === output) {
        for (var i = 0; i < record.addedNodes.length; i++) remember(record.addedNodes[i]);
      } else remember(record.target);
    });
    changed.forEach(readLine);
    while (output.children.length > 80) output.removeChild(output.firstElementChild);
    wrapper.scrollTop = wrapper.scrollHeight;
  });
  observer.observe(output, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] });
}());
