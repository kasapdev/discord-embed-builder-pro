/* =====================================================================
   Discord Embed Builder Pro — Markdown renderer (markdown.js)
   Classic script. Exposes window.DCMD.render(rawText) -> safe HTML string.

   Renders the subset of Discord markdown used in embeds:
     ```code blocks```   **bold**   *italic* / _italic_
     __underline__       ~~strike~~  `inline code`
     [label](url)

   Strategy: escape HTML FIRST (so user input can never inject markup),
   then tokenize code blocks, inline code, and links into placeholders so
   inline formatting (bold/italic/etc.) never touches the generated HTML
   tags. Finally apply inline formatting to the remaining plain text and
   restore the tokens.
   ===================================================================== */
(function () {
  'use strict';

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // Only allow safe link protocols; otherwise drop the href (render label only).
  function safeUrl(url) {
    var u = String(url).trim();
    if (/^(https?:|mailto:|discord:\/\/)/i.test(u)) return u;
    return null;
  }

  // Apply inline emphasis to a chunk of already-escaped, token-free text.
  function emphasis(text) {
    text = text.replace(/\*\*([\s\S]+?)\*\*/g, '<strong>$1</strong>');     // **bold**
    text = text.replace(/__([\s\S]+?)__/g, '<u>$1</u>');                   // __underline__
    text = text.replace(/~~([\s\S]+?)~~/g, '<del>$1</del>');               // ~~strike~~
    text = text.replace(/(^|[^*])\*(?!\s)([^*\n]+?)\*(?!\*)/g, '$1<em>$2</em>'); // *italic*
    text = text.replace(/(^|[^_])_(?!\s)([^_\n]+?)_(?!_)/g, '$1<em>$2</em>');    // _italic_
    return text;
  }

  // Control-char sentinels (U+0001 / U+0002) wrap each placeholder index so a
  // placeholder can never collide with user text. Built via fromCharCode so the
  // source file stays plain ASCII. Literal occurrences are stripped from input.
  var L = String.fromCharCode(1);
  var R = String.fromCharCode(2);
  var TOKEN_RE = new RegExp(L + '([0-9]+)' + R, 'g');
  var STRIP_RE = new RegExp('[' + L + R + ']', 'g');

  function render(raw) {
    if (raw == null || raw === '') return '';
    var safe = esc(String(raw).replace(STRIP_RE, ''));
    var tokens = [];

    function token(html) {
      tokens.push(html);
      return L + (tokens.length - 1) + R;
    }

    // 1) Fenced code blocks ```...```
    safe = safe.replace(/```(?:[a-zA-Z0-9_+-]*\n)?([\s\S]*?)```/g, function (_, code) {
      return token('<pre class="dc-codeblock"><code>' + code.replace(/\n$/, '') + '</code></pre>');
    });

    // 2) Inline code `...`
    safe = safe.replace(/`([^`\n]+?)`/g, function (_, code) {
      return token('<code class="dc-inline">' + code + '</code>');
    });

    // 3) Links [label](url) — label gets emphasis; whole anchor is tokenized so
    //    its attributes (target="_blank" etc.) are never re-processed by emphasis.
    safe = safe.replace(/\[([^\]]+)\]\(([^()\s]*(?:\([^()\s]*\)[^()\s]*)*)\)/g, function (whole, label, url) {
      var href = safeUrl(url.replace(/&amp;/g, '&'));
      var inner = emphasis(label);
      if (!href) return token(inner); // unsafe protocol -> render label only
      return token('<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' + inner + '</a>');
    });

    // 4) Emphasis on the remaining plain text
    safe = emphasis(safe);

    // 5) Newlines -> <br>
    safe = safe.replace(/\n/g, '<br>');

    // 6) Restore tokens
    safe = safe.replace(TOKEN_RE, function (_, i) { return tokens[+i]; });

    // 7) Tidy stray <br> directly hugging code blocks
    safe = safe.replace(/<br>(<pre)/g, '$1').replace(/(<\/pre>)<br>/g, '$1');

    return safe;
  }

  window.DCMD = { render: render, safeUrl: safeUrl };
})();
