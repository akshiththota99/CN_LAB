// script.js - improved for in-page program viewing (vanilla JS)
document.addEventListener('DOMContentLoaded', () => {
  const programList = document.getElementById('programList');
  const viewerSection = document.getElementById('viewerSection');
  const listSection = document.getElementById('listSection');
  const codeBlock = document.getElementById('codeBlock');
  const backBtn = document.getElementById('backBtn');
  const downloadBtn = document.getElementById('downloadBtn');
  const copyBtn = document.getElementById('copyBtn');
  const fileNotice = document.getElementById('fileNotice');

  // Simple client-side cache to avoid refetching
  const cache = {};

  // Add click listeners to list items
  programList.querySelectorAll('li[data-file]').forEach(li => {
    li.addEventListener('click', () => openProgram(li.dataset.file));
  });

  backBtn.addEventListener('click', () => {
    viewerSection.classList.add('hidden');
    listSection.classList.remove('hidden');
    codeBlock.textContent = '';
    fileNotice.textContent = '';
  });

  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(codeBlock.textContent);
      flashNotice('Code copied to clipboard');
    } catch (e) {
      flashNotice('Copy failed: ' + e.message);
    }
  });

  downloadBtn.addEventListener('click', () => {
    const filename = downloadBtn.dataset.filename || 'program.txt';
    const blob = new Blob([codeBlock.textContent], {type: 'text/plain'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });

  function flashNotice(msg, timeout = 1800) {
    fileNotice.textContent = msg;
    fileNotice.classList.add('visible');
    setTimeout(() => fileNotice.classList.remove('visible'), timeout);
  }

  async function openProgram(path) {
    listSection.classList.add('hidden');
    viewerSection.classList.remove('hidden');
    codeBlock.textContent = 'Loading ' + path + ' ...';
    downloadBtn.dataset.filename = path.split('/').pop();

    try {
      let text;
      if (cache[path]) {
        text = cache[path];
      } else {
        const resp = await fetch(path);
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        text = await resp.text();
        cache[path] = text;
      }
      // Render with simple syntax highlight for C/text
      codeBlock.textContent = text;
      syntaxHighlightCode(codeBlock);
      codeBlock.scrollTop = 0;
      flashNotice('Loaded ' + path);
    } catch (err) {
      codeBlock.textContent = '// Error loading file: ' + err.message;
      flashNotice('Failed to load file: ' + err.message);
    }
  }

  // Simple regex-based syntax highlighting for C-like languages.
  function syntaxHighlightCode(codeEl) {
    // We'll transform content into HTML inside the <code> element.
    const src = codeEl.textContent;
    // escape HTML
    const esc = src.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

    // Token patterns (order matters)
    const patterns = [
      {regex: /\/\*[^]*?\*\//g, cls: 'token-comment'}, // block comments
      {regex: /\/\/.*$/gm, cls: 'token-comment'}, // line comments
      {regex: /"(?:\\.|[^"\\])*"/g, cls: 'token-string'}, // double quoted strings
      {regex: /'(?:\\.|[^'\\])'/g, cls: 'token-string'}, // char literal
      {regex: /\b(int|char|float|double|short|long|signed|unsigned|void|struct|enum|typedef)\b/g, cls: 'token-type'},
      {regex: /\b(if|else|for|while|do|switch|case|break|continue|return|goto)\b/g, cls: 'token-keyword'},
      {regex: /\b(sizeof|malloc|free|printf|scanf|fopen|fclose|fread|fwrite|memcpy|memset|exit)\b/g, cls: 'token-func'},
      {regex: /\b([0-9]+)\b/g, cls: 'token-number'}
    ];

    let html = esc;
    // Apply patterns sequentially by marking matches with placeholders to avoid nested replacements
    const marks = [];
    patterns.forEach((p, idx) => {
      html = html.replace(p.regex, match => {
        const key = `___HL${idx}_${marks.length}___`;
        marks.push({key, html: `<span class="${p.cls}">${match}</span>`});
        return key;
      });
    });
    // Restore marks
    marks.forEach(m => { html = html.replace(m.key, m.html); });
    codeEl.innerHTML = html;
  }

  // keyboard: Esc goes back
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !viewerSection.classList.contains('hidden')) {
      backBtn.click();
    }
  });
});
