import { describe, it, expect, beforeEach } from 'vitest';
import { escHtml, formatDate, sanitize, wordCount, insertText, insertLinePrefix } from '../lib/utils.js';

// ── escHtml ───────────────────────────────────────────
describe('escHtml', () => {
  it('escapes ampersands', () => {
    expect(escHtml('a & b')).toBe('a &amp; b');
  });
  it('escapes < and >', () => {
    expect(escHtml('<script>')).toBe('&lt;script&gt;');
  });
  it('escapes double quotes', () => {
    expect(escHtml('"hello"')).toBe('&quot;hello&quot;');
  });
  it('leaves safe strings unchanged', () => {
    expect(escHtml('Hello World 123')).toBe('Hello World 123');
  });
  it('handles empty string', () => {
    expect(escHtml('')).toBe('');
  });
  it('coerces non-strings', () => {
    expect(escHtml(42)).toBe('42');
  });
});

// ── sanitize ──────────────────────────────────────────
describe('sanitize', () => {
  it('removes illegal filename characters', () => {
    expect(sanitize('my/note:file')).toBe('my_note_file');
  });
  it('removes < > " | ? *', () => {
    expect(sanitize('<note>')).toBe('_note_');
  });
  it('leaves safe names unchanged', () => {
    expect(sanitize('My Note 2024')).toBe('My Note 2024');
  });
  it('falls back to Untitled for empty string', () => {
    expect(sanitize('')).toBe('Untitled');
  });
  it('falls back to Untitled for null/undefined', () => {
    expect(sanitize(null)).toBe('Untitled');
    expect(sanitize(undefined)).toBe('Untitled');
  });
});

// ── wordCount ─────────────────────────────────────────
describe('wordCount', () => {
  it('counts words in a sentence', () => {
    expect(wordCount('hello world foo')).toBe(3);
  });
  it('handles multiple spaces', () => {
    expect(wordCount('hello   world')).toBe(2);
  });
  it('handles leading/trailing whitespace', () => {
    expect(wordCount('  hello world  ')).toBe(2);
  });
  it('returns 0 for empty string', () => {
    expect(wordCount('')).toBe(0);
  });
  it('returns 0 for whitespace-only string', () => {
    expect(wordCount('   ')).toBe(0);
  });
  it('returns 0 for null/undefined', () => {
    expect(wordCount(null)).toBe(0);
    expect(wordCount(undefined)).toBe(0);
  });
  it('counts words with newlines', () => {
    expect(wordCount('line one\nline two')).toBe(4);
  });
});

// ── formatDate ────────────────────────────────────────
describe('formatDate', () => {
  it('returns "just now" for timestamps within last minute', () => {
    expect(formatDate(Date.now() - 5000)).toBe('just now');
  });
  it('returns minutes ago for timestamps within last hour', () => {
    expect(formatDate(Date.now() - 5 * 60 * 1000)).toBe('5m ago');
  });
  it('returns hours ago for timestamps within last day', () => {
    expect(formatDate(Date.now() - 3 * 60 * 60 * 1000)).toBe('3h ago');
  });
  it('returns days ago for timestamps within last week', () => {
    expect(formatDate(Date.now() - 2 * 24 * 60 * 60 * 1000)).toBe('2d ago');
  });
  it('returns formatted date for older timestamps', () => {
    const old = new Date('2020-01-15').getTime();
    const result = formatDate(old);
    expect(result).toMatch(/Jan/);
    expect(result).toMatch(/15/);
  });
});

// ── insertText ────────────────────────────────────────
describe('insertText', () => {
  function makeTextarea(value = '', selStart = 0, selEnd = 0) {
    const ta = document.createElement('textarea');
    ta.value = value;
    ta.selectionStart = selStart;
    ta.selectionEnd = selEnd;
    document.body.appendChild(ta);
    return ta;
  }

  it('wraps selected text with before/after markers', () => {
    const ta = makeTextarea('hello world', 0, 5); // selects "hello"
    insertText(ta, '**', '**', 'bold');
    expect(ta.value).toBe('**hello** world');
  });

  it('inserts placeholder when nothing is selected', () => {
    const ta = makeTextarea('hello ', 6, 6);
    insertText(ta, '**', '**', 'bold text');
    expect(ta.value).toBe('hello **bold text**');
  });

  it('inserts prefix-only text with no after', () => {
    const ta = makeTextarea('text', 0, 0);
    insertText(ta, '# ', '', '');
    expect(ta.value).toBe('# text');
  });
});

// ── insertLinePrefix ──────────────────────────────────
describe('insertLinePrefix', () => {
  function makeTextarea(value = '', cursorPos = 0) {
    const ta = document.createElement('textarea');
    ta.value = value;
    ta.selectionStart = cursorPos;
    ta.selectionEnd = cursorPos;
    document.body.appendChild(ta);
    return ta;
  }

  it('adds prefix to the current line', () => {
    const ta = makeTextarea('hello', 3);
    insertLinePrefix(ta, '> ');
    expect(ta.value).toBe('> hello');
  });

  it('removes prefix if already present (toggle)', () => {
    const ta = makeTextarea('> hello', 5);
    insertLinePrefix(ta, '> ');
    expect(ta.value).toBe('hello');
  });

  it('adds prefix to the correct line in multiline text', () => {
    const ta = makeTextarea('line one\nline two', 10); // cursor on "line two"
    insertLinePrefix(ta, '- ');
    expect(ta.value).toBe('line one\n- line two');
  });
});
