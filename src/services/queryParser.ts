export type QueryMeta = {
  isBoolean: boolean;
  clauses: string[];
};

type Token =
  | { type: 'AND' | 'OR' | 'NOT' | 'LPAREN' | 'RPAREN' }
  | { type: 'TERM'; value: string };

function tokenizeQuery(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const len = input.length;

  while (i < len) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'LPAREN' });
      i += 1;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'RPAREN' });
      i += 1;
      continue;
    }
    if (ch === '"') {
      let j = i + 1;
      while (j < len && input[j] !== '"') j += 1;
      const phrase = input.slice(i + 1, j).trim().toLowerCase();
      if (phrase) tokens.push({ type: 'TERM', value: phrase });
      i = j + 1;
      continue;
    }
    if (ch === '-' && i + 1 < len && !/\s/.test(input[i + 1])) {
      tokens.push({ type: 'NOT' });
      i += 1;
      continue;
    }

    let j = i;
    while (j < len && !/[\s()"]/.test(input[j])) j += 1;
    const raw = input.slice(i, j);
    const upper = raw.toUpperCase();
    if (upper === 'AND') {
      tokens.push({ type: 'AND' });
    } else if (upper === 'OR') {
      tokens.push({ type: 'OR' });
    } else if (upper === 'NOT') {
      tokens.push({ type: 'NOT' });
    } else if (raw.trim()) {
      tokens.push({ type: 'TERM', value: raw.trim().toLowerCase() });
    }
    i = j;
  }

  return tokens;
}

/**
 * Evaluates a boolean text query supporting AND, OR, NOT / -term,
 * "quoted phrases", and parentheses against a target haystack string.
 * Multiple adjacent terms default to implicit AND.
 */
export function compileBooleanQuery(rawQuery: string): {
  meta: QueryMeta;
  test: (haystack: string) => boolean;
} {
  const trimmed = rawQuery.trim();
  if (!trimmed) {
    return {
      meta: { isBoolean: false, clauses: [] },
      test: () => true,
    };
  }

  const tokens = tokenizeQuery(trimmed);
  if (tokens.length === 0) {
    return {
      meta: { isBoolean: false, clauses: [] },
      test: () => true,
    };
  }

  const isBoolean =
    tokens.some((t) => t.type !== 'TERM') ||
    trimmed.includes('"') ||
    trimmed.includes('(');

  const clauses = tokens
    .filter((t): t is { type: 'TERM'; value: string } => t.type === 'TERM')
    .map((t) => t.value);

  const test = (haystack: string): boolean => {
    const lower = haystack.toLowerCase();
    let pos = 0;

    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    const parseOr = (): boolean => {
      let left = parseAnd();
      while (peek()?.type === 'OR') {
        consume();
        const right = parseAnd();
        left = left || right;
      }
      return left;
    };

    const parseAnd = (): boolean => {
      let left = parseNot();
      while (peek()) {
        const next = peek();
        if (next.type === 'OR' || next.type === 'RPAREN') break;
        if (next.type === 'AND') consume();
        const right = parseNot();
        left = left && right;
      }
      return left;
    };

    const parseNot = (): boolean => {
      if (peek()?.type === 'NOT') {
        consume();
        return !parseNot();
      }
      return parsePrimary();
    };

    const parsePrimary = (): boolean => {
      const tok = peek();
      if (!tok) return true;
      if (tok.type === 'LPAREN') {
        consume();
        const val = parseOr();
        if (peek()?.type === 'RPAREN') consume();
        return val;
      }
      if (tok.type === 'TERM') {
        consume();
        return lower.includes(tok.value);
      }
      // Stray operator fallback: skip and keep evaluating gracefully
      consume();
      return true;
    };

    return parseOr();
  };

  return {
    meta: { isBoolean, clauses },
    test,
  };
}
