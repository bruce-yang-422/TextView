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

describe('無限捲動：同一頁有多篇文章（商業周刊的結構）', () => {
  const story = (n, words) => '<main class="Single" id="Single_'+n+'"><div class="Single-left-part">'+
    '<h1>第'+n+'篇：'+words+'</h1><div class="Single-author-row-name">撰文者：作者'+n+'</div>'+
    '<div class="Single-article WebContent">'+
    ('<p>第'+n+'篇的內文，談的是'+words+'。這是一段足夠長的文章內容，包含逗號、句號，用來確認只會擷取正在閱讀的那一篇。</p>').repeat(10)+
    '</div></div></main>';
  const page = title => '<html><head><title>'+title+'</title>'+
    '<meta property="og:title" content="第1篇：企業傳承"><meta property="og:url" content="https://www.businessweekly.com.tw/focus/blog/1">'+
    '<meta property="og:description" content="第一篇的摘要"></head><body>'+
    story(1, '企業傳承')+story(2, '高齡職場')+story(3, '家族信託')+'</body></html>';

  it('沒有版面資訊時，依頁面標題（捲動時會被網站更新）選出正在看的那篇', () => {
    const article = load(page('第2篇：高齡職場－商周'), 'https://www.businessweekly.com.tw/focus/blog/2');
    const text = textOf(article);
    expect(article.title).toBe('第2篇：高齡職場');
    expect(text).toContain('第2篇的內文');
    expect(text).not.toContain('第1篇的內文');
    expect(text).not.toContain('第3篇的內文');
    expect(article.authors).toEqual(['作者2']);
    expect(article.leadText).toBe('');
  });

  it('依畫面位置選出視窗上方三分之一處的那篇', () => {
    const article = load(page('商周'), 'https://www.businessweekly.com.tw/focus/blog/3', document => {
      // Pretend the page is scrolled so that the third article covers the upper part of the viewport.
      const positions = {Single_1: [-3000, -1800], Single_2: [-1800, 100], Single_3: [100, 1500]};
      for (const [id, [top, bottom]] of Object.entries(positions)) {
        document.getElementById(id).getBoundingClientRect = () => ({top, bottom, height: bottom - top});
      }
    });
    expect(article.title).toBe('第3篇：家族信託');
    expect(textOf(article)).toContain('第3篇的內文');
    expect(textOf(article)).not.toContain('第2篇的內文');
  });

  it('一般文章頁的相關文章摘要卡片不會被當成多篇文章', () => {
    const teaser = n => '<article class="card"><h2>相關文章'+n+'</h2><p>簡短摘要。</p></article>';
    const article = load('<html><head><title>主文</title></head><body><main><article><h1>主文</h1>'+
      ('<p>主文的段落，這是一段足夠長的文章內容，包含逗號、句號。</p>').repeat(6)+'</article>'+
      teaser(1)+teaser(2)+teaser(3)+'</main></body></html>', 'https://example.com/post');
    expect(article.title).toBe('主文');
    expect(textOf(article)).toContain('主文的段落');
  });
});

describe('Markdown 匯出', () => {
  const html = `<html><head><title>格式測試</title></head><body><article><h1>格式測試</h1>
    <p>中英混排的 <strong>粗體 bold</strong>、<em>斜體</em>、<del>刪除</del>、<ins>插入</ins>、<mark>標記</mark>，
    H<sub>2</sub>O 與 x<sup>2</sup>，以及 <abbr title="HyperText Markup Language">HTML</abbr> 縮寫，還有 <code>npm run build</code>。</p>
    <p>星號 * 與底線 _ 和 [方括號] 要跳脫。</p>
    <ul><li><input type="checkbox" checked> 已完成</li><li><input type="checkbox"> 未完成</li></ul>
    <ol><li>第一步</li><li>第二步<ul><li>子項目</li></ul></li></ol>
    <table><caption>選舉結果</caption><tr><th>政黨</th><th>席次</th></tr><tr><td>甲黨 | A</td><td>27</td></tr></table>
    <pre><code class="language-js">const a = "~~~";\n\n\nconsole.log(a);</code></pre>
    <blockquote><p>引用第一段</p><p>引用第二段</p></blockquote>
    <p><a href="https://example.com/a b">有空格的連結</a> <img src="https://example.com/p.png" alt="圖片"></p>
    </article></body></html>`;
  const markdown = markdownOf(load(html, 'https://example.com/post'));

  it('輸出乾淨、結構正確的 Markdown', () => {
    expect(markdown).toBe([
      '# 格式測試',
      '',
      '中英混排的 **粗體 bold**、*斜體*、~~刪除~~、++插入++、==標記==， H~2~O 與 x^2^，以及 HTML 縮寫，還有 `npm run build`。',
      '',
      '星號 \\* 與底線 \\_ 和 \\[方括號\\] 要跳脫。',
      '',
      '- [x] 已完成',
      '- [ ] 未完成',
      '',
      '1. 第一步',
      '2. 第二步',
      '   - 子項目',
      '',
      '選舉結果',
      '',
      '| 政黨 | 席次 |',
      '| --- | --- |',
      '| 甲黨 \\| A | 27 |',
      '',
      '~~~~js',
      'const a = "~~~";',
      '',
      '',
      'console.log(a);',
      '~~~~',
      '',
      '> 引用第一段',
      '>',
      '> 引用第二段',
      '',
      '[有空格的連結](<https://example.com/a%20b>) ![圖片](<https://example.com/p.png>)',
      '',
      '<https://example.com/post>',
      '',
      '*[HTML]: HyperText Markup Language'
    ].join('\n'));
  });

  it('不會出現只有空白的行，也不會有多個連續空行（程式碼區塊除外）', () => {
    const outsideCode = markdown.replace(/~~~~js[\s\S]*?~~~~/, 'CODE');
    expect(outsideCode).not.toMatch(/^[ \t]+$/m);
    expect(outsideCode).not.toMatch(/\n{3,}/);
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
