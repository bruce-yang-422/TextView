// 字讀：把閱讀內容轉成純文字、Markdown、HTML、JSON 並下載。
// 必須在正文加上中英文 span 之前呼叫，匯出的副本才會是乾淨的 DOM。
export function createExporters({title, byline, leadText, sourceUrl, authors, publishedAt, rawMarkdown, body, showImages}) {
  function plain(element) {
    function read(node) {
      if (node.nodeType === Node.TEXT_NODE) return node.data.replace(/\s+/g, ' ');
      if (node.tagName === 'IMG') return '';
      if (node.tagName === 'BR') return '\n';
      if (node.tagName === 'PRE') return '\n'+node.textContent+'\n';
      if (node.tagName === 'TR') return '\n'+[...node.cells].map(cell => read(cell).trim()).join(' | ')+'\n';
      const value = [...node.childNodes].map(read).join('');
      if (node.tagName === 'LI') return value.trim() ? '\n- '+value.trim() : '';
      return /^(H[1-6]|P|DIV|SECTION|UL|OL|BLOCKQUOTE|FIGURE|FIGCAPTION|TABLE|CAPTION|DL|DT|DD)$/.test(node.tagName) ? '\n'+value.trim()+'\n' : value;
    }
    return read(element).replace(/^[ \t]+$|[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
  }
  const articleText = [leadText, plain(body)].filter(Boolean).join('\n\n');
  const text = [title, byline, articleText, sourceUrl].filter(Boolean).join('\n\n');
  const exportBody = body.cloneNode(true);
  const abbreviations = new Map();
  function escapeMarkdown(text) {
    return text.replace(/([\\*_\[\]`~^+=<>])/g, '\\$1');
  }
  const blockTags = /^(?:BLOCKQUOTE|DD|DIV|DL|DT|FIGCAPTION|FIGURE|H[1-6]|HR|LI|OL|P|PRE|SECTION|TABLE|UL)$/;
  const isBlock = node => node?.nodeType === Node.ELEMENT_NODE && blockTags.test(node.tagName);
  // Collapse runs of blank lines to one and empty whitespace-only lines, leaving code fences untouched.
  function tidyBlankLines(text) {
    const output = [];
    let fence = null;
    for (const line of text.split('\n')) {
      const marker = line.trim().match(/^(~{3,}|`{3,})/)?.[1];
      if (fence) {
        output.push(line);
        if (marker && marker[0] === fence[0] && marker.length >= fence.length && line.trim() === marker) fence = null;
        continue;
      }
      if (marker) fence = marker;
      if (!line.trim()) {
        if (output.length && output[output.length - 1] !== '') output.push('');
        continue;
      }
      output.push(line);
    }
    while (output[0] === '') output.shift();
    while (output[output.length - 1] === '') output.pop();
    return output.join('\n');
  }
  const isCompactRow = node => node.classList?.contains('compact-row') ||
    (node.tagName === 'DIV' && node.textContent.trim() &&
    !node.querySelector('div, section, p, br, h1, h2, h3, h4, h5, h6, ul, ol, dl, table, blockquote, pre, figure, img'));
  function markdownChildren(node) {
    const children = [...node.childNodes];
    const pieces = [];
    for (let index = 0; index < children.length; index++) {
      const child = children[index];
      if (!isCompactRow(child)) {
        pieces.push(markdown(child));
        continue;
      }
      const rows = [markdown(child).trim()];
      let next = index + 1;
      while (next < children.length) {
        const candidate = children[next];
        if (candidate.nodeType === Node.TEXT_NODE && !candidate.data.trim()) {
          next++;
          continue;
        }
        if (!isCompactRow(candidate)) break;
        rows.push(markdown(candidate).trim());
        index = next++;
      }
      pieces.push('\n\n'+rows.join('\\'+'\n')+'\n\n');
    }
    return pieces.join('');
  }
  function markdown(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      // Indentation between block elements is layout, not text; a stray space would indent the next block.
      if (!node.data.trim() && (isBlock(node.previousSibling) || isBlock(node.nextSibling))) return '';
      return escapeMarkdown(node.data.replace(/\s+/g, ' '));
    }
    if (/^H[1-6]$/.test(node.tagName)) return '#'.repeat(Number(node.tagName[1]))+' '+node.textContent.trim()+'\n\n';
    if (node.tagName === 'PRE') {
      const language = node.querySelector('code')?.className.match(/(?:^| )language-([\w+-]+)/)?.[1] || '';
      const fence = '~'.repeat(Math.max(3, ...Array.from(node.textContent.matchAll(/~+/g), match => match[0].length + 1)));
      return fence+language+'\n'+node.textContent.replace(/\n$/, '')+'\n'+fence+'\n\n';
    }
    if (node.tagName === 'UL' || node.tagName === 'OL') {
      return [...node.children].filter(item => item.tagName === 'LI').map((item, index) => {
        const lead = node.tagName === 'OL' ? (index+1)+'. ' : '- ';
        const task = item.querySelector(':scope > input, :scope > p > input');
        // A nested list starts on its own line and is indented under the item's text.
        const value = tidyBlankLines([...item.childNodes]
          .map(child => (child.tagName === 'UL' || child.tagName === 'OL' ? '\n' : '')+markdown(child)).join(''));
        const lines = value.split('\n');
        return lead+(task ? (task.checked ? '[x] ' : '[ ] ') : '')+lines[0].trimStart()+
          lines.slice(1).map(line => '\n'+(line ? ' '.repeat(lead.length)+line : '')).join('')+'\n';
      }).join('')+'\n';
    }
    if (node.tagName === 'TABLE') {
      const rows = [...node.rows];
      if (!rows.length) return '';
      const width = Math.max(...rows.map(row => row.cells.length));
      if (!width) return '';
      const cells = row => Array.from({length:width}, (_, index) =>
        (row?.cells[index] ? markdown(row.cells[index]) : '').trim().replace(/\|/g, '\\|').replace(/\n+/g, ' '));
      const line = values => '| '+values.join(' | ')+' |';
      const hasHeader = [...rows[0].cells].some(cell => cell.tagName === 'TH');
      const caption = node.caption ? markdown(node.caption).trim() : '';
      const header = hasHeader ? rows.shift() : null;
      const table = [line(cells(header)), line(Array(width).fill('---')), ...rows.map(row => line(cells(row)))].join('\n');
      // A blank line keeps the caption from being read as part of the table.
      return '\n\n'+(caption ? caption+'\n\n' : '')+table+'\n\n';
    }
    if (node.tagName === 'IMG') return '!['+escapeMarkdown(node.alt)+'](<'+node.dataset.src+'>)';
    if (node.tagName === 'BR') return '\\'+'\n';
    if (node.tagName === 'CODE') {
      const value = node.textContent;
      const tick = '`'.repeat(Math.max(1, ...Array.from(value.matchAll(/`+/g), match => match[0].length + 1)));
      const padded = /^`|`$|^ .* $/.test(value) ? ' '+value+' ' : value;
      return tick+padded+tick;
    }
    const joined = markdownChildren(node);
    const marks = {B:'**',STRONG:'**',I:'*',EM:'*',DEL:'~~',S:'~~',SUB:'~',SUP:'^',INS:'++',MARK:'=='};
    if (marks[node.tagName]) {
      const mark = marks[node.tagName];
      return joined.split('\n').map((line, index, lines) => {
        const hardBreak = index < lines.length - 1 && line.endsWith('\\');
        const text = hardBreak ? line.slice(0, -1) : line;
        const marked = text.trim() ? text.replace(/^(\s*)(.*?)(\s*)$/, (_, before, inner, after) =>
          before+mark+inner+mark+after) : text;
        return marked+(hardBreak ? '\\' : '');
      }).join('\n');
    }
    if (node.tagName === 'A' && node.hasAttribute('href')) return '['+joined+'](<'+node.href+'>)';
    if (node.tagName === 'ABBR' && node.title && joined.trim()) abbreviations.set(joined, node.title.replace(/\s+/g, ' '));
    if (node.tagName === 'DT') return joined.trim()+'\n';
    if (node.tagName === 'DD') return ': '+joined.trim()+'\n';
    if (node.tagName === 'DL') return joined+'\n';
    if (node.tagName === 'BLOCKQUOTE') {
      return '\n\n'+tidyBlankLines(joined).split('\n').map(line => line ? '> '+line : '>').join('\n')+'\n\n';
    }
    if (/^(P|DIV|SECTION|FIGURE|FIGCAPTION)$/.test(node.tagName)) {
      const content = joined.replace(/(?:\\\n\s*)+$/, '').trim();
      return content ? '\n\n'+content+'\n\n' : '';
    }
    return joined;
  }
  function html() {
    const output = document.implementation.createHTMLDocument(title);
    const charset = output.createElement('meta');
    charset.setAttribute('charset', 'utf-8');
    output.head.prepend(charset);
    const stylesheet = output.createElement('style');
    stylesheet.textContent = 'body{max-width:75ch;margin:2rem auto;padding:0 1rem;font:17px/1.75 system-ui,sans-serif;overflow-wrap:anywhere}h1,h2,h3{line-height:1.35;break-after:avoid}h2,h3{margin-top:1.5em}figure{margin:1.25em 0}figcaption,.lead,.credits{color:#525252}figcaption{font-size:.86em}blockquote{margin:1.3em 0;padding-inline-start:1em;border-inline-start:3px solid #777}img{max-width:100%;height:auto}pre{white-space:pre-wrap}';
    stylesheet.textContent += '.table-scroll{max-width:100%;overflow-x:auto;margin:1em 0}table{width:100%;border-collapse:collapse}th,td{border:1px solid #aeb7c2;padding:.4em .55em;vertical-align:top}th{background:#edf1f5;text-align:start}caption{text-align:start;padding:.35em 0}@media print{.table-scroll{overflow:visible}tr{break-inside:avoid}}';
    stylesheet.textContent += '.compact-row+.compact-row{margin-block-start:0}.compact-row:has(+.compact-row){margin-block-end:0}';
    output.head.append(stylesheet);
    const caption = output.createElement('h1');
    caption.textContent = title;
    const credits = output.createElement('p');
    credits.className = 'credits';
    credits.textContent = byline;
    const link = output.createElement('p');
    link.textContent = sourceUrl;
    output.body.append(caption);
    if (leadText) {
      const introduction = output.createElement('p');
      introduction.className = 'lead';
      introduction.textContent = leadText;
      output.body.append(introduction);
    }
    if (byline) output.body.append(credits);
    const articleCopy = exportBody.cloneNode(true);
    const includeImages = showImages();
    for (const image of articleCopy.querySelectorAll('img')) {
      if (includeImages) {
        image.src = image.dataset.src;
        image.removeAttribute('data-src');
      } else {
        image.remove();
      }
    }
    output.body.append(articleCopy, link);
    return '<!doctype html>\n'+output.documentElement.outerHTML;
  }
  const basename = title.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').trim().slice(0,100) || 'textview';
  function download(url, extension) {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = basename+'.'+extension;
    anchor.click();
  }
  function exportFile(extension, type, value) {
    const url = URL.createObjectURL(new Blob([value], {type}));
    download(url, extension);
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  const markdownBody = body.cloneNode(true);
  function markdownDocument() {
    abbreviations.clear();
    return rawMarkdown ?? [
      '# '+escapeMarkdown(title.replace(/\s+/g, ' ')),
      escapeMarkdown(leadText),
      escapeMarkdown(byline),
      tidyBlankLines(markdown(markdownBody)),
      '<'+sourceUrl+'>',
      [...abbreviations].map(([term, meaning]) => '*['+term+']: '+meaning).join('\n')
    ].filter(Boolean).join('\n\n');
  }
  function jsonDocument() {
    const articleData = {title, sourceUrl, text:articleText};
    if (authors.length) articleData.authors = authors;
    if (publishedAt) articleData.publishedAt = publishedAt;
    return JSON.stringify(articleData,null,2);
  }
  return {text, html, markdownDocument, jsonDocument, download, exportFile};
}
