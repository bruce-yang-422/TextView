import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {describe, expect, it} from 'vitest';
import {extract} from '../src/extract.js';
import {createExporters} from '../src/export.js';

const fixture = name => readFileSync(new URL('./fixtures/'+name, import.meta.url), 'utf8');

// prepare(document) reproduces what the page's own scripts would have done before the user
// clicks the extension icon (jsdom does not run page scripts).
function load(html, url, prepare) {
  const dom = new JSDOM(html, {url, pretendToBeVisual: true});
  prepare?.(dom.window.document);
  return extract(dom.window.document);
}
const textOf = article => article.content.textContent.replace(/\s+/g, ' ').trim();
const imagesOf = article => [...article.content.querySelectorAll('img')].map(image => image.dataset.src);
function markdownOf(article) {
  const body = article.content.ownerDocument.createElement('article');
  body.append(article.content.cloneNode(true));
  return createExporters({...article, body, showImages: () => true}).markdownDocument();
}

describe('MediaWiki 條目（維基百科）', () => {
  const article = load(fixture('mediawiki.html'), 'https://zh.wikipedia.org/wiki/2014年示範市地方選舉');
  const text = textOf(article);

  it('選中連結很多的正文，而不是短小的維護提示框', () => {
    expect(text).toContain('被視為2016年總統選舉的前哨戰');
    expect(text).toContain('年輕選民的投票意向大幅轉變');
    expect(text.length).toBeGreaterThan(300);
  });

  it('移除維護提示框、[編輯] 連結、導覽框與網站外框', () => {
    for (const noise of ['中立性有爭議', '引用資料', '形似評論', '編輯', '分類索引', '隱私政策', '2022年']) {
      expect(text).not.toContain(noise);
    }
  });

  it('保留結果表格與資訊框圖片（取 srcset 中最大的版本）', () => {
    const cells = [...article.content.querySelectorAll('td')].map(cell => cell.textContent.trim());
    expect(cells).toContain('48.1%');
    expect(imagesOf(article)).toContain('https://thumb.wikimedia.org/map/240px-Map.png');
  });

  it('標題取自頁面 h1，且不重複出現在正文', () => {
    expect(article.title).toBe('2014年示範市地方選舉');
    expect(article.content.querySelector('h1')).toBeNull();
  });

  it('即使提示框沒有可辨識的 class，短小乾淨的區塊也不會勝過連結很多的長正文', () => {
    const linked = (words, index) => words.map(word => '<a href="/wiki/'+word+index+'">'+word+'</a>').join('、');
    const paragraphs = Array.from({length: 8}, (_, index) =>
      '<p>本段介紹'+linked(['選舉制度', '政黨提名', '投票方式', '選區劃分'], index)+'的演變，並說明各項制度對選情與政黨版圖的影響，以及選後各界的檢討與改革建議。</p>').join('');
    const article = load('<title>條目</title><main><h1>條目</h1>'+
      '<div class="notice-wrap"><div class="notice-text"><p>此條目的內容可能需要更新，部分資料可能已經過時，請協助補充最新的資訊與可靠來源。</p>'+
      '<p>此條目需要補充更多來源，以便讓讀者能夠查證內容的準確性與完整性。</p></div></div>'+
      '<div class="page-text">'+paragraphs+'</div></main>', 'https://wiki.example.org/wiki/條目');
    expect(textOf(article)).toContain('選後各界的檢討與改革建議');
  });

  it('匯出 Markdown 時保留表格', () => {
    expect(markdownOf(article)).toContain('| 政黨 | 市長 | 議員席次 | 得票率 |');
  });
});

describe('新聞輪播相簿（明報文章頁的結構）', () => {
  const showGallery = document => {
    // The page runs $('#topimage').show() and reveals the current slide.
    document.querySelector('#topimage').style.display = 'block';
    document.querySelector('#lower').style.display = 'block';
    document.querySelector('#zoomedimg [id^=zoom]').style.display = 'block';
  };
  const article = load(fixture('news-gallery.html'), 'https://news.example.com/pns/article/1', showGallery);
  const text = textOf(article);

  it('帶入正文前方相簿裡所有投影片的圖片，包含 display:none 的那幾張', () => {
    expect(imagesOf(article)).toEqual([1, 2, 3, 4].map(n => 'https://img.example.com/news/hotpot-'+n+'.jpg'));
  });

  it('使用 data-original 而不是灰色佔位圖', () => {
    expect(imagesOf(article).some(src => src.includes('grey.gif'))).toBe(false);
  });

  it('正文完整，且不含相簿控制鈕與其他新聞的縮圖列', () => {
    expect(text.startsWith('【示範新聞】')).toBe(true);
    expect(text).toContain('推廣期至明年二月');
    for (const noise of ['prev', 'next', '其他新聞', '要聞']) expect(text).not.toContain(noise);
  });
});

describe('被廣告切開的一般新聞頁', () => {
  const article = load(fixture('news-split.html'), 'https://news.example.com/2026/green-space');
  const text = textOf(article);

  it('合併被廣告切成兩段的正文', () => {
    expect(text).toContain('新版都市綠地規範將於下個月正式上路');
    expect(text).toContain('否則效果有限');
  });

  it('移除廣告、延伸閱讀、側欄、分享按鈕與 CSS 隱藏的選單', () => {
    for (const noise of ['廣告', '延伸閱讀', '別的新聞', '另一篇', '熱門文章', '側欄', '分享到', '行動版選單']) {
      expect(text).not.toContain(noise);
    }
  });

  it('圖片：解析 lazy-load 與 <picture>，略過追蹤像素與廣告圖', () => {
    expect(imagesOf(article)).toEqual([
      'https://news.example.com/images/park.jpg',
      'https://news.example.com/images/roof-1600.webp'
    ]);
  });

  it('讀取作者與發佈日期', () => {
    expect(article.authors).toEqual(['林小華']);
    expect(article.byline).toBe('林小華 · 2026-11-20');
  });

  it('匯出 Markdown 含標題、作者、圖片與原文連結', () => {
    const markdown = markdownOf(article);
    expect(markdown.startsWith('# 城市綠地新規上路')).toBe(true);
    expect(markdown).toContain('林小華 · 2026-11-20');
    expect(markdown).toContain('![市區公園](<https://news.example.com/images/park.jpg>)');
    expect(markdown).toContain('<https://news.example.com/2026/green-space>');
  });
});

describe('邊界情況', () => {
  const paragraph = '這是一段足夠長的文章內容，包含逗號、句號。用來確認擷取規則在各種頁面結構下的行為。';

  it('以連結清單為主體的頁面不會被當成雜訊清掉', () => {
    const items = Array.from({length: 12}, (_, index) => '<li><a href="/tool/'+index+'">Tool '+index+'</a></li>').join('');
    const article = load('<title>Awesome</title><main><h1>Awesome</h1><p>A curated list of tools, with notes.</p><ul>'+items+'</ul></main>',
      'https://example.com/awesome');
    expect(article.content.querySelectorAll('a')).toHaveLength(12);
  });

  it('隱藏但內容很長的「閱讀全文」區塊會保留', () => {
    const article = load('<title>T</title><style>.more{display:none}</style><article><h1>T</h1><p>'+paragraph+'</p>'+
      '<div class="more">'+('<p>'+paragraph+'</p>').repeat(8)+'</div></article>', 'https://example.com/more');
    expect(textOf(article).split('擷取規則').length - 1).toBe(9);
  });

  it('單獨隱藏的彈出視窗即使有圖片也會移除', () => {
    const article = load('<title>T</title><style>.popup{display:none}</style><div class="popup"><img src="/promo.jpg" alt=""><p>訂閱電子報</p></div>'+
      '<article><h1>T</h1><p>'+paragraph+'</p><p>'+paragraph+'</p></article>', 'https://example.com/popup');
    expect(imagesOf(article)).toEqual([]);
    expect(textOf(article)).not.toContain('訂閱電子報');
  });

  it('內容不足時回傳很短的正文，由閱讀介面提示使用者', () => {
    const article = load('<title>短</title><body><p>短</p></body>', 'https://example.com/empty');
    expect(textOf(article).length).toBeLessThan(40);
  });

  it('單頁應用程式（例如 YouTube）站內切換後，不採用過期的 og:title 與 og:description', () => {
    const page = (ogUrl, ogTitle, title) => '<html><head><title>'+title+'</title>'+
      '<meta property="og:url" content="'+ogUrl+'"><meta property="og:title" content="'+ogTitle+'">'+
      '<meta property="og:description" content="第一支影片的說明"><meta property="article:published_time" content="2026-11-11T00:00:00Z">'+
      '</head><body><article><p>'+paragraph+'</p><p>'+paragraph+'</p></article></body></html>';
    const stale = load(page('https://www.youtube.com/watch?v=first', '日本鐵路便當', '(5) 綠營全台席次增加 - YouTube'),
      'https://www.youtube.com/watch?v=second');
    expect(stale.title).toBe('綠營全台席次增加 - YouTube');
    expect(stale.leadText).toBe('');
    expect(stale.publishedAt).toBeUndefined();
    // A canonical og:url that only differs by a slug still describes this page.
    const canonical = load(page('https://news.example.com/2026/123-green-space', '城市綠地新規上路', '城市綠地新規上路 | 示範日報'),
      'https://news.example.com/2026/123');
    expect(canonical.title).toBe('城市綠地新規上路');
    expect(canonical.publishedAt).toBe('2026-11-11T00:00:00Z');
  });

  it('Markdown 原始檔保留原文供匯出', () => {
    const article = load('<title>README.md</title><body><pre># 標題\n\n內容</pre></body>', 'https://example.com/README.md');
    expect(article.rawMarkdown).toBe('# 標題\n\n內容');
  });
});
