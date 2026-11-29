// 字讀：從目前頁面擷取文章標題、作者、日期與正文。
// 只讀取傳入的 document，不改動頁面也不跳出提示，方便在測試中對 HTML fixture 執行。
// 回傳擷取結果；document 沒有 <body> 時回傳 null。
export function extract(doc = document) {
  const win = doc.defaultView;
  const {Node} = win;
  const sourceUrl = win.location.href;
  const pageUrl = new URL(sourceUrl);
  pageUrl.hash = '';
  const rawMarkdown = /\.(?:md|markdown|mdown|mkd)$/i.test(win.location.pathname) &&
    doc.body?.children.length === 1 && doc.body.firstElementChild.tagName === 'PRE'
    ? doc.body.firstElementChild.textContent : null;
  const inlineText = value => value.replace(/\s+/g, ' ').trim();
  // Single-page apps such as YouTube change the URL without updating <meta> tags, so after in-app
  // navigation og:title, og:description and friends still describe the first page that was loaded.
  // Treat them as stale when og:url points elsewhere and og:title does not match the document title
  // (a canonical URL that merely differs, e.g. by a slug, keeps a matching title).
  function describesThisPage(value) {
    try {
      const url = new URL(value, sourceUrl);
      if (url.pathname.replace(/\/$/, '') !== pageUrl.pathname.replace(/\/$/, '')) return false;
      return [...url.searchParams].every(([key, item]) => pageUrl.searchParams.get(key) === item);
    } catch {
      return true;
    }
  }
  // Infinite-scroll sites (e.g. 商業周刊, which appends <main class="Single"> per article) keep several
  // complete articles on one page. Read the one the reader is looking at, not the first one.
  const fullArticles = (() => {
    const candidates = [...doc.querySelectorAll('main, article, [itemtype*="Article"]')]
      .filter(node => node.querySelector('h1') && inlineText(node.textContent).length >= 400);
    return candidates.filter(node => !candidates.some(other => other !== node && other.contains(node)));
  })();
  const currentArticle = (() => {
    if (fullArticles.length < 2) return null;
    const rects = fullArticles.map(node => node.getBoundingClientRect());
    if (rects.every(rect => !rect.height)) {
      // No layout information (e.g. tests): fall back to the article whose heading matches the page title.
      return fullArticles.find(node => doc.title.includes(inlineText(node.querySelector('h1').textContent))) || null;
    }
    // The article under the upper third of the viewport; otherwise the one with the most of itself on screen.
    const line = win.innerHeight / 3;
    const under = fullArticles.find((node, index) => rects[index].top <= line && rects[index].bottom > line);
    if (under) return under;
    const visible = rect => Math.max(0, Math.min(rect.bottom, win.innerHeight) - Math.max(rect.top, 0));
    return fullArticles.reduce((best, node, index) => visible(rects[index]) > visible(rects[fullArticles.indexOf(best)]) ? node : best);
  })();
  const ogUrl = doc.querySelector('meta[property="og:url"]')?.getAttribute('content');
  const ogTitle = inlineText(doc.querySelector('meta[property="og:title"]')?.getAttribute('content') || '');
  // Page-level <meta> tags describe the first article of an infinite-scroll page.
  const staleMeta = (Boolean(ogUrl) && !describesThisPage(ogUrl) && Boolean(ogTitle) && !inlineText(doc.title).includes(ogTitle)) ||
    Boolean(currentArticle && currentArticle !== fullArticles[0]);
  const metadata = (selectors, root = doc) => [...new Set([...root.querySelectorAll(selectors)]
    .filter(node => !(staleMeta && node.tagName === 'META'))
    .map(node => inlineText(node.getAttribute('content') || node.getAttribute('datetime') || node.textContent))
    .filter(Boolean))];
  // "(3) Video title - YouTube": drop the unread-notification count some sites prefix to the title.
  const title = inlineText((currentArticle && currentArticle.querySelector('h1').textContent) ||
    metadata('meta[property="og:title"]')[0] ||
    doc.querySelector('article h1, main h1')?.textContent || doc.title.replace(/^\(\d+\+?\)\s+/, ''));
  const isBusinessWeekly = /^(?:www\.)?businessweekly\.com\.tw$/i.test(pageUrl.hostname);
  const isBusinessWeeklyHome = isBusinessWeekly && pageUrl.pathname === '/';
  const authors = metadata('meta[name="author"], meta[name="article:author"], [rel="author"]', currentArticle && staleMeta ? currentArticle : doc)
    .filter(value => !/^https?:/i.test(value));
  if (isBusinessWeekly && !authors.length) {
    const author = metadata('.Single-author-row-name', currentArticle || doc.querySelector('main.Single') || doc)[0]
      ?.replace(/^撰文者\s*[:：]\s*/, '');
    if (author) authors.push(author);
  }
  const publishedAt = metadata('meta[property="article:published_time"], meta[itemprop="datePublished"], time[itemprop="datePublished"]')[0];
  const byline = [authors.join('、'), publishedAt && publishedAt.replace(/^(\d{4}-\d{2}-\d{2})T.*$/, '$1')]
    .filter(Boolean).join(' · ');
  const clean = doc.body?.cloneNode(true);
  if (!clean) return null;
  // Find the copies of the other articles now, while the clone still mirrors the live page;
  // they are removed after hidden elements are pruned (that pass relies on the two trees matching).
  const pathOf = node => {
    const path = [];
    for (let current = node; current !== doc.body; current = current.parentElement) {
      path.unshift([...current.parentElement.children].indexOf(current));
    }
    return path;
  };
  const otherArticles = currentArticle ? fullArticles.filter(node => node !== currentArticle)
    .map(node => pathOf(node).reduce((copy, index) => copy?.children[index], clean)).filter(Boolean) : [];
  const proseLength = node => [...node.querySelectorAll('p, blockquote, pre')]
    .reduce((sum, block) => sum + inlineText(block.textContent).length, 0);
  const linkRatio = node => {
    const length = inlineText(node.textContent).length;
    if (node.matches('a[href]')) return 1;
    const links = [...node.querySelectorAll('a[href]')].reduce((sum, link) => sum + inlineText(link.textContent).length, 0);
    return Math.min(1, links / Math.max(1, length));
  };
  // Carousel slides are hidden until the gallery script shows them; keep them so article photos survive.
  const isSlide = node => Boolean(node.className && typeof node.className === 'string' && node.querySelector('img') &&
    [...(node.parentElement?.children || [])].some(sibling => sibling !== node &&
      sibling.tagName === node.tagName && sibling.className === node.className));
  // The clone has no layout, so read visibility from the live page and prune the matching copies.
  function pruneHidden(live, copy) {
    const skip = new Set(['SOURCE', 'TRACK', 'SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT', 'LINK', 'META', 'BR', 'WBR', 'AREA']);
    const hidden = [];
    let budget = 20000;
    (function walk(from, to) {
      if (from.children.length !== to.children.length) return;
      for (let index = 0; index < from.children.length && budget > 0; index++) {
        const element = from.children[index];
        if (element.namespaceURI !== 'http://www.w3.org/1999/xhtml' || skip.has(element.tagName)) continue;
        budget--;
        const style = win.getComputedStyle(element);
        if (style.display === 'none') {
          // Collapsed "read more" bodies keep their prose; menus, modals and templates are dropped.
          if (proseLength(element) < 300 && !isSlide(element)) hidden.push(to.children[index]);
          continue;
        }
        walk(element, to.children[index]);
      }
    })(live, copy);
    hidden.forEach(node => node.remove());
  }
  pruneHidden(doc.body, clean);
  otherArticles.forEach(node => node.remove());
  const unlikelyTokens = new Set(('ad ads adsense advert advertisement banner breadcrumb breadcrumbs comment comments ' +
    'community consent cookie disqus footer gdpr masthead menu modal newsletter outbrain overlay pager pagination ' +
    'popular popup promo promotion ranking recommend recommended recommendation related remark replies rss share ' +
    'sharing shoutbox sidebar skyscraper social sponsor sponsored subscribe subscription taboola tags toolbar ' +
    'trending widget').split(' '));
  const likelyTokens = new Set('article body content entry hentry main markdown post prose story text'.split(' '));
  function classWeight(node) {
    const tokens = (node.id+' '+(node.getAttribute('class') || '')).replace(/([a-z])([A-Z])/g, '$1 $2')
      .toLowerCase().split(/[^a-z0-9]+/);
    return (tokens.some(token => likelyTokens.has(token)) ? 1 : 0) - (tokens.some(token => unlikelyTokens.has(token)) ? 1 : 0);
  }
  const pageChrome = [
    'script', 'style', 'noscript', 'nav', 'aside', 'footer', 'form', 'dialog', 'audio',
    '[hidden]', '[aria-hidden="true"]', '[role="navigation"]', '[role="dialog"]',
    '[role="banner"]', '[role="contentinfo"]', '[role="complementary"]',
    '.breadcrumbs', '.breadcrumb', '.post-share-buttons', '.share-buttons', '.social-share',
    '.related-articles', '.related-posts', '.subscribe-banner', '.subscription-banner',
    '.audio-player', '.article-audio', '.gift-article', '#comments', '.comments',
    '.advertisement', '[aria-label="廣告"]', '.related-content', '.recommended-articles',
    '.fb-post', '.fb-video', '.instagram-media', '.twitter-tweet',
    // MediaWiki: maintenance notices, "[edit]" links and print-hidden UI.
    '.ambox', '.mw-editsection', '.noprint'
  ];
  clean.querySelectorAll(pageChrome.join(',')).forEach(node => node.remove());
  // Script-driven controls are links to "#" or "javascript:": a gallery's prev/next buttons, and
  // its thumbnail strip (text-free links around images without alt text) that only switches slides.
  clean.querySelectorAll('a[href="#"], a[href^="javascript:" i]').forEach(link => {
    const label = inlineText(link.textContent);
    const images = [...link.querySelectorAll('img')];
    const thumbnails = images.length && !label && images.every(image => !image.getAttribute('alt')?.trim());
    if ((!images.length && label.length <= 12) || thumbnails) link.remove();
  });
  clean.querySelectorAll('[style]').forEach(node => {
    if ((node.style.display === 'none' || node.style.visibility === 'hidden') && !isSlide(node)) node.remove();
  });
  const bodySelector = '[itemprop~="articleBody"], .post-body, .entry-content, .article-body, .article__body, .article-content, .article__content, .article-content-body';
  const contentRoots = bodySelector+', article, main, [role="main"]';
  for (const node of [...clean.querySelectorAll('[class], [id]')]) {
    if (!clean.contains(node) || node.tagName === 'A' || classWeight(node) >= 0) continue;
    if (node.matches(contentRoots) || node.querySelector(contentRoots) || node.closest('pre, table')) continue;
    if (proseLength(node) >= 500 || [...node.querySelectorAll('h1')].some(h1 => inlineText(h1.textContent) === title)) continue;
    node.remove();
  }
  function chooseArticleRoot(root) {
    const candidates = new Set(['ARTICLE', 'MAIN', 'SECTION', 'DIV', 'TD']);
    const proseTags = new Set(['P', 'PRE', 'BLOCKQUOTE', 'LI', 'FIGCAPTION', 'TD']);
    const stats = new Map();
    const scored = [];
    let best = root;
    let bestScore = 0;
    // Aggregate each subtree once so large pages do not repeatedly scan the same paragraphs.
    const nodes = [root, ...root.querySelectorAll('*')];
    for (const node of nodes.reverse()) {
      const entry = {text:0, links:0, prose:0, blocks:0, hasTitle:false};
      for (const child of node.childNodes) {
        if (child.nodeType === Node.TEXT_NODE) entry.text += inlineText(child.data).length;
        const nested = stats.get(child);
        if (!nested) continue;
        entry.text += nested.text;
        entry.links += nested.links;
        entry.prose += nested.prose;
        entry.blocks += nested.blocks;
        entry.hasTitle ||= nested.hasTitle;
      }
      if (node.matches('a[href]')) entry.links = entry.text;
      if (node.tagName === 'H1' && inlineText(node.textContent) === title) entry.hasTitle = true;
      const nonLinkText = Math.max(0, entry.text - entry.links);
      const linkRatio = entry.links / Math.max(1, entry.text);
      if (!entry.blocks && proseTags.has(node.tagName) && nonLinkText >= 20 && linkRatio < .5) {
        entry.prose = Math.min(500, nonLinkText);
        entry.blocks = 1;
      }
      stats.set(node, entry);
      const explicit = node.matches(bodySelector);
      if (node !== root && !explicit && !candidates.has(node.tagName) && !node.matches('[role="main"]')) continue;
      if (nonLinkText < 40 || linkRatio > .65) continue;
      const density = entry.prose / Math.max(1, nonLinkText);
      const structure = (explicit ? 1.3 : node.tagName === 'ARTICLE' ? 1.16 : node === root ? .75 : 1) *
        (node === root ? 1 : 1 + .12 * classWeight(node));
      const score = (Math.log1p(nonLinkText) + 1.6 * Math.log1p(entry.prose) + .5 * Math.log1p(entry.blocks)) *
        (0.55 + .45 * density) * (1-linkRatio)**2 * structure;
      scored.push({node, score, entry});
    }
    // Log scaling alone lets a short, link-free notice box outrank a long link-rich article
    // (e.g. Wikipedia maintenance templates), so weight each candidate by its share of the page's prose.
    const totalProse = stats.get(root).prose;
    for (const {node, score, entry} of scored) {
      const share = totalProse ? Math.min(1, entry.prose / totalProse) : 1;
      const weighted = score * (.45 + .55 * Math.sqrt(share)) + (entry.hasTitle ? .5 : 0);
      if (weighted > bestScore) {
        best = node;
        bestScore = weighted;
      }
    }
    return {best, stats};
  }
  // Articles split by ads or paywall markers live in sibling blocks; pull those siblings back in.
  function mergeSiblings(best, stats) {
    const parent = best.parentElement;
    const bestStats = stats.get(best);
    if (!parent || !bestStats) return best;
    const siblings = [...parent.children];
    const ratio = node => stats.get(node).links / Math.max(1, stats.get(node).text);
    // Same tag and class as the chosen block (e.g. two <div class="story-part">) is a strong signal,
    // so even a short chunk between two ads is merged.
    const sameKind = node => node.tagName === best.tagName && node.className && node.className === best.className;
    const keep = new Set(siblings.filter(node => node === best || (stats.has(node) && ratio(node) < .25 &&
      stats.get(node).prose >= (sameKind(node) ? 40 : Math.max(160, bestStats.prose * .2)))));
    // A lead photo or gallery often sits just before the text block, e.g. <div id="topimage"> then <article>.
    for (let index = siblings.indexOf(best) - 1, taken = 0; index >= 0 && taken < 2; index--) {
      const node = siblings[index];
      if (!stats.has(node)) continue;
      const entry = stats.get(node);
      if (!node.querySelector('img') && !node.matches('img')) {
        if (entry.text) break;
        continue;
      }
      // Galleries carry little text besides prev/next links, so only judge link density on real text.
      if (entry.text - entry.links >= 300 || (entry.text > 40 && ratio(node) >= .5)) break;
      keep.add(node);
      taken++;
    }
    if (keep.size === 1) return best;
    const kept = siblings.flatMap((node, index) => keep.has(node) ? [index] : []);
    const first = Math.max(0, kept[0] - 1);
    const last = kept[kept.length-1];
    for (let index = first; index <= last; index++) {
      const node = siblings[index];
      if (keep.has(node) || !stats.has(node) || ratio(node) >= .5) continue;
      const media = node.matches('figure, picture, img') || (node.querySelector('img') && stats.get(node).text < 200);
      if (media || (index > first && node.matches('h2, h3, h4, h5, h6, p, blockquote, ul, ol, dl, table, pre'))) keep.add(node);
    }
    let inside = false;
    for (const node of [...parent.childNodes]) {
      if (keep.has(node)) inside = node !== siblings[last];
      else if (node.nodeType !== Node.TEXT_NODE || !inside) node.remove();
    }
    return parent;
  }
  // Remove "related reading" blocks, ad labels and link grids that sit inside the article itself.
  function tidyContent(root) {
    const relatedLabel = /^(?:延伸閱讀|相關(?:文章|新聞|閱讀|報導|連結|影音)|推薦(?:閱讀|文章|新聞)|你可能(?:也)?(?:會)?(?:喜歡|有興趣|想看)|猜你喜歡|熱門(?:文章|新聞)|更多(?:文章|新聞|報導|內容)|看更多|related(?: articles| posts| stories| content)?|read (?:more|next|also)|recommended(?: for you| reading)?|you (?:may|might) also like|more stories)\s*[:：]?$/i;
    const relatedPrefix = /^(?:延伸閱讀|相關(?:文章|新聞|閱讀|報導)|推薦閱讀|看更多|related|read (?:more|also))\s*[:：|｜]/i;
    const adLabel = /^(?:廣告|贊助內容|advertisement|sponsored(?: content)?|ad)$/i;
    for (const node of [...root.querySelectorAll('h2, h3, h4, h5, h6, p, div, li, strong, b, span, header')]) {
      if (!root.contains(node) || node.closest('pre, table')) continue;
      const label = inlineText(node.textContent);
      if (!label || label.length > 200) continue;
      if (relatedPrefix.test(label) && node.matches('p, div, li') && linkRatio(node) >= .5) {
        node.remove();
        continue;
      }
      const isAd = adLabel.test(label);
      if (label.length > 40 || (!isAd && !relatedLabel.test(label))) continue;
      let block = node;
      while (block.parentElement && block.parentElement !== root && inlineText(block.parentElement.textContent) === label) {
        block = block.parentElement;
      }
      const next = block.nextElementSibling;
      if (!isAd && next && next.querySelector('a[href]') && linkRatio(next) >= .3) next.remove();
      block.remove();
    }
    const total = inlineText(root.textContent).length;
    const stats = new Map();
    for (const node of [...root.querySelectorAll('*')].reverse()) {
      const entry = {text:0, links:0, count:0, kept:false};
      for (const child of node.childNodes) {
        if (child.nodeType === Node.TEXT_NODE) entry.text += inlineText(child.data).length;
        const nested = stats.get(child);
        if (!nested) continue;
        entry.text += nested.text;
        entry.links += nested.links;
        entry.count += nested.count;
        entry.kept ||= nested.kept;
      }
      if (node.matches('a[href]')) {
        entry.links = entry.text;
        entry.count++;
      }
      if (/^(?:PRE|CODE|TABLE)$/.test(node.tagName)) entry.kept = true;
      stats.set(node, entry);
      // Children are visited first, so a removed child no longer counts toward its parent.
      // Blocks with almost no text are image galleries (linked photos plus prev/next), not link lists.
      if (entry.kept || entry.count < 3 || entry.text < 20 || !/^(?:DIV|SECTION|UL|OL|DL)$/.test(node.tagName)) continue;
      const ratio = entry.links / Math.max(1, entry.text);
      const threshold = /^(?:UL|OL)$/.test(node.tagName) ? .8 : .55;
      if (ratio > threshold && entry.text < total * .3 &&
          (node.textContent.match(/[,，、。；;.!?！？]/g) || []).length < 5) node.remove();
    }
  }
  const magazine = isBusinessWeekly ? clean.querySelector('main.Single .Single-left-part') : null;
  const magazineBody = magazine?.querySelector('.Single-article.WebContent');
  const source = magazineBody?.textContent.trim().length >= 100
    ? magazineBody
    : (() => {
      const {best, stats} = chooseArticleRoot(clean);
      return best === clean ? best : mergeSiblings(best, stats);
    })();
  const nestedArticles = [...source.querySelectorAll('article')];
  const primaryArticle = nestedArticles.find(article => inlineText(article.querySelector('h1')?.textContent || '') === title);
  for (const nested of nestedArticles) {
    const heading = nested.querySelector('h1');
    if (heading && inlineText(heading.textContent) !== title &&
        (source.matches('article') || (primaryArticle && !nested.contains(primaryArticle)))) nested.remove();
  }
  if (!rawMarkdown) tidyContent(source);
  function imageSource(image) {
    const width = Number(image.getAttribute('width'));
    const height = Number(image.getAttribute('height'));
    if (width && height && width <= 3 && height <= 3) return '';
    const lazy = ['data-src', 'data-original', 'data-lazy-src', 'data-actualsrc', 'data-hi-res-src', 'data-full-src', 'data-url']
      .map(name => image.getAttribute(name)).find(value => value && !value.startsWith('data:'));
    if (lazy) return lazy;
    const sets = [image.getAttribute('data-srcset'), image.getAttribute('srcset'),
      ...(image.parentElement?.tagName === 'PICTURE'
        ? [...image.parentElement.querySelectorAll('source')].flatMap(item => [item.getAttribute('data-srcset'), item.getAttribute('srcset')])
        : [])];
    let best = '', bestSize = -1;
    for (const set of sets.filter(Boolean)) {
      for (const part of set.split(/,\s+/)) {
        const [url, descriptor = '1x'] = part.trim().split(/\s+/);
        const size = parseFloat(descriptor) * (descriptor.endsWith('x') ? 1000 : 1);
        if (url && !url.startsWith('data:') && (size || 0) > bestSize) {
          best = url.replace(/,$/, '');
          bestSize = size || 0;
        }
      }
    }
    return best || image.getAttribute('src') || '';
  }
  const tags = new Set('H1 H2 H3 H4 H5 H6 P DIV SECTION UL OL LI BLOCKQUOTE PRE FIGURE FIGCAPTION IMG A CODE STRONG B EM I S DEL ABBR DL DT DD SUB SUP INS MARK TABLE CAPTION THEAD TBODY TFOOT TR TH TD BR INPUT'.split(' '));
  const content = doc.createDocumentFragment();
  function copy(from, into) {
    for (const child of from.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        into.append(doc.createTextNode(child.data));
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        if (!tags.has(child.tagName)) {
          if (!['IFRAME', 'SVG', 'VIDEO', 'AUDIO', 'OBJECT', 'EMBED', 'BUTTON', 'INPUT', 'TEMPLATE'].includes(child.tagName)) copy(child, into);
          continue;
        }
        if (child.tagName === 'H1' && inlineText(child.textContent) === title) continue;
        const element = doc.createElement(child.tagName.toLowerCase());
        if (child.tagName === 'TH' || child.tagName === 'TD') {
          if (child.colSpan > 1) element.colSpan = child.colSpan;
          if (child.rowSpan !== 1) element.rowSpan = child.rowSpan;
          if (child.tagName === 'TH' && child.scope) element.scope = child.scope;
        }
        if (child.tagName === 'INPUT') {
          if (child.type !== 'checkbox' || !child.closest('li')) continue;
          element.type = 'checkbox';
          element.disabled = true;
          element.checked = child.checked;
        }
        if (child.tagName === 'CODE') {
          const language = [...child.classList].find(name => /^language-[\w+-]+$/.test(name));
          if (language) element.classList.add(language);
        }
        if (child.tagName === 'ABBR') element.title = child.title;
        if (child.tagName === 'A' && child.hasAttribute('href')) {
          try {
            const url = new URL(child.getAttribute('href'), sourceUrl);
            if (/^https?:$/.test(url.protocol)) element.href = url.href;
          } catch {}
        }
        if (child.tagName === 'IMG') {
          try {
            const url = new URL(imageSource(child), sourceUrl);
            if (!/^https?:$/.test(url.protocol) || url.href === sourceUrl) continue;
            element.dataset.src = url.href;
            element.alt = child.getAttribute('alt') || '';
          } catch { continue; }
        } else {
          copy(child, element);
        }
        if (child.tagName === 'TABLE') {
          const wrapper = doc.createElement('div');
          wrapper.className = 'table-scroll';
          wrapper.tabIndex = 0;
          wrapper.setAttribute('role', 'region');
          wrapper.setAttribute('aria-label', element.caption?.textContent.trim() || '文章表格');
          wrapper.append(element);
          into.append(wrapper);
        } else {
          into.append(element);
        }
      }
    }
  }
  function businessWeeklyHome() {
    const home = doc.createDocumentFragment();
    const sections = [
      ['焦點新聞', '#mix_slider_wrap .item:not(.slick-cloned)', 'h2 a[href]'],
      ['最新文章', 'article.limited-free figure', 'figcaption p a[href]'],
      ['大家都在看', 'article.reading-ranking #Rankingbox li', '.box-content a[href]'],
      ['你可能有興趣', '#articleContent4 figure', 'figcaption p a[href]']
    ];
    for (const [label, cards, titleSelector] of sections) {
      const group = doc.createElement('section');
      const heading = doc.createElement('h2');
      heading.textContent = label;
      group.append(heading);
      const seen = new Set();
      for (const card of doc.querySelectorAll(cards)) {
        const headline = card.querySelector(titleSelector);
        const captionText = inlineText(headline?.textContent || '');
        if (!captionText || !/^https?:$/.test(headline.protocol) || seen.has(headline.href)) continue;
        seen.add(headline.href);
        const figure = doc.createElement('figure');
        const photo = card.querySelector('picture img, img[alt]');
        const cover = card.querySelector('.cover_bg')?.style.backgroundImage
          .match(/^url\(["']?([^"')]+)["']?\)$/)?.[1];
        const photoUrl = photo?.getAttribute('data-original') || photo?.getAttribute('data-src') ||
          photo?.getAttribute('src') || cover;
        if (photoUrl) {
          const image = doc.createElement('img');
          image.dataset.src = photoUrl;
          image.alt = photo?.alt || '';
          figure.append(image);
        }
        const caption = doc.createElement('figcaption');
        const category = inlineText(card.querySelector('.tag, .Article-source, .Tag-text')?.textContent || '');
        if (category) caption.append(category+' · ');
        const link = doc.createElement('a');
        link.href = headline.href;
        link.textContent = captionText;
        caption.append(link);
        figure.append(caption);
        group.append(figure);
      }
      if (seen.size) home.append(group);
    }
    return home;
  }
  const homepage = isBusinessWeeklyHome ? businessWeeklyHome() : null;
  const magazineSummary = source === magazineBody ? magazine.querySelector('section.Single-summary') : null;
  if (source === magazineBody) {
    const coverImage = magazine.querySelector('.Single-image img');
    if (coverImage) {
      const cover = doc.createElement('figure');
      cover.append(coverImage.cloneNode(true));
      const caption = magazine.querySelector('.Single-image-description');
      if (caption?.textContent.trim()) {
        const figureCaption = doc.createElement('figcaption');
        figureCaption.textContent = inlineText(caption.textContent);
        cover.append(figureCaption);
      }
      const opening = doc.createDocumentFragment();
      opening.append(cover);
      copy(opening, content);
    }
    if (magazineSummary) copy(magazineSummary, content);
  }
  copy(homepage?.hasChildNodes() ? homepage : source, content);
  function isCommandRow(node) {
    if (!node.matches('p, div') || node.querySelector('p, div, br, img, ul, ol, table, pre')) return false;
    const command = node.querySelector('b, strong, code');
    if (!command) return false;
    const prefix = inlineText(command.textContent);
    return /^[a-z][\w-]*(?:\.[a-z][\w-]*)+(?:\s|$)/i.test(prefix) &&
      inlineText(node.textContent).startsWith(prefix);
  }
  for (const row of content.querySelectorAll('p, div')) {
    if (!isCommandRow(row)) continue;
    const next = row.nextElementSibling;
    if (next && isCommandRow(next)) {
      row.classList.add('compact-row');
      next.classList.add('compact-row');
    }
  }
  const description = metadata('meta[property="og:description"]')[0];
  const leadText = !isBusinessWeeklyHome && !magazineSummary && description && (publishedAt || source.matches('article, [itemprop~="articleBody"]')) &&
    !inlineText(content.textContent).includes(description) ? description : '';
  return {sourceUrl, pageUrl, title, authors, publishedAt, byline, rawMarkdown, content,
    homeList: Boolean(homepage?.hasChildNodes()), leadText};
}
