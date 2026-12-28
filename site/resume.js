// J. resume reader. Runs in the browser: the file's text never leaves this device.
//   await R.read(file) -> { read: true, words, pages, phone, email, link, sections, numbers, verbs, personal, skills, families }
//                      or { read: false, why: 'scan' | 'network' | 'broken' }
// Only these findings are saved, never the text. The live product can do the same on the server.
(function () {
  const D = window.JOBS_DATA;
  // PDF reading needs pdf.js. PROTOTYPE: loaded from a CDN, only when someone adds a PDF. Host it ourselves before launch.
  const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/';
  let lib;
  const pdfjs = () => (lib ??= import(`${PDFJS}pdf.min.mjs`).then((m) => { m.GlobalWorkerOptions.workerSrc = `${PDFJS}pdf.worker.min.mjs`; return m; }).catch((e) => { lib = null; throw Object.assign(e, { why: 'network' }); }));

  async function pdfText(buf) {
    const m = await pdfjs();
    const doc = await m.getDocument({ data: buf, isEvalSupported: false }).promise;
    let text = '';
    for (let i = 1; i <= Math.min(doc.numPages, 8); i++) {
      const page = await doc.getPage(i), c = await page.getTextContent();
      let last = null;   // PDFs store scraps of text with positions: join scraps that touch, break where the line changes
      c.items.forEach((t) => {
        if (!t.str && !t.hasEOL) return;
        const [, , , , x, y] = t.transform, size = Math.hypot(t.transform[2], t.transform[3]) || 10;
        if (last && Math.abs(y - last.y) > size * 0.5) text += '\n'; else if (last && x - last.end > size * 0.15) text += ' ';
        text += t.str; last = { y, end: x + t.width };
      });
      (await page.getAnnotations()).forEach((a) => { if (a.url) text += `\n${a.url}`; });   // links hidden behind words
      text += '\n';
    }
    return { text, pages: doc.numPages };
  }

  // A .docx is a zip. Find word/document.xml in its directory and unpack that one file.
  async function docxText(buf) {
    const v = new DataView(buf), u8 = new Uint8Array(buf), dec = new TextDecoder();
    let e = buf.byteLength - 22;
    while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw Object.assign(new Error('not a zip'), { why: 'broken' });
    let at = v.getUint32(e + 16, true), xml = '', links = '';
    for (let n = v.getUint16(e + 10, true); n > 0; n--) {
      const method = v.getUint16(at + 10, true), size = v.getUint32(at + 20, true), nl = v.getUint16(at + 28, true), xl = v.getUint16(at + 30, true), cl = v.getUint16(at + 32, true), off = v.getUint32(at + 42, true);
      const name = dec.decode(u8.subarray(at + 46, at + 46 + nl));
      if (name === 'word/document.xml' || name === 'word/_rels/document.xml.rels') {
        const start = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true), raw = u8.slice(start, start + size);
        const out = method === 8 ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : dec.decode(raw);
        if (name.endsWith('.rels')) links = (out.match(/Target="(https?:|mailto:)[^"]+"/g) || []).join('\n'); else xml = out;
      }
      at += 46 + nl + xl + cl;
    }
    const text = xml.replace(/<\/w:p>/g, '\n').replace(/<w:tab\/>|<w:br\/>/g, ' ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
    return { text: `${text}\n${links}`, pages: Math.max(1, Math.round(text.split(/\s+/).length / 520)) };
  }

  const VERBS = 'achieved analysed analyzed automated built closed collaborated conducted coordinated created cut delivered designed developed drove edited executed generated grew handled implemented improved increased integrated introduced launched led maintained managed migrated negotiated optimised optimized organised organized planned prepared presented processed produced reduced reported resolved saved scheduled sold solved streamlined supervised supported tested trained wrote'.split(' ');
  const safe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const has = (text, word) => new RegExp(`(^|[^a-z0-9])${safe(word.toLowerCase())}($|[^a-z0-9])`).test(text);
  const ALSO = { 'HTML/CSS': ['html', 'css'], 'Node.js': ['node.js', 'nodejs', 'node js'], 'Next.js': ['next.js', 'nextjs'], 'REST APIs': ['rest api', 'rest apis', 'restful'], 'CI/CD': ['ci/cd', 'jenkins', 'github actions'], 'A/B tests': ['a/b test', 'a/b tests', 'a/b testing'], 'Power BI': ['power bi', 'powerbi'], Excel: ['excel', 'ms excel', 'advanced excel'], 'Google Analytics': ['google analytics', 'ga4'], Dashboards: ['dashboard', 'dashboards'], 'Machine learning': ['machine learning', 'ml'], 'Social media': ['social media', 'smm'] };

  function look(raw, pages) {
    const text = raw.replace(/[^\S\n]+/g, ' '), low = text.toLowerCase(), words = (text.match(/[A-Za-z][A-Za-z'’.+#/-]*/g) || []).length;
    // Lines with a real number in them: not a year, a date, a phone number or a pin code.
    const numbers = text.split(/\n/).filter((l) => /\d/.test(l) && !/@|https?:/.test(l) && /(\d+(\.\d+)?\s?(%|\+|x\b|k\b|cr|crore|lakh|lac|million|hours?|days?|users?|customers?|clients?|people|members|projects?|reports?|calls?|leads?|orders?)|₹\s?\d|rs\.?\s?\d)/i.test(l)).length;
    const sect = (re) => text.split(/\n/).some((l) => l.trim().length < 48 && re.test(l));
    return {
      read: true, words, pages,
      phone: /(\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}/.test(text), email: /[\w.+-]+@[\w-]+\.[\w.]+/.test(text), link: /linkedin\.com|github\.com|behance\.net|dribbble\.com|portfolio|gitlab\.com|medium\.com/i.test(text),
      sections: { work: sect(/experience|employment|work history|internship|projects?/i), study: sect(/education|academic|qualification/i), skills: sect(/skills|tools|technolog|competenc/i) },
      numbers, verbs: VERBS.filter((v) => has(low, v)).length,
      personal: /father['’]?s name|mother['’]?s name|marital status|date of birth|\bd\.?o\.?b\b|religion|\bcaste\b|passport no/i.test(text),
      skills: D.ALL_SKILLS.filter((s) => (ALSO[s] || [s]).some((w) => has(low, w))),
      families: Object.keys(D.FAMILIES).filter((f) => D.FAMILIES[f].titles.some((t) => has(low, t))),
    };
  }

  async function read(file) {
    try {
      const buf = await file.arrayBuffer();
      const { text, pages } = /\.pdf$/i.test(file.name) ? await pdfText(buf) : await docxText(buf);
      return text.replace(/\s/g, '').length < 120 ? { read: false, why: 'scan' } : look(text, pages);
    } catch (e) { return { read: false, why: e?.why || 'broken' }; }
  }

  // Same rules wherever a resume is added.
  const bad = (f) => (!/\.(pdf|docx)$/i.test(f.name) ? (/\.doc$/i.test(f.name) ? 'That’s an old Word file. Save it as PDF or .docx and try again.' : 'That file won’t work. Use a PDF or Word file.') : f.size > 5242880 ? 'That file is over 5 MB. Save a smaller PDF.' : '');
  window.R = { read, bad, look };
})();
