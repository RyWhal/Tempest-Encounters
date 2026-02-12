const PRECEDENCE = { '+': 1, '-': 1, '*': 2, '/': 2 };
const FUNCTIONS = new Set(['min', 'max', 'clamp', 'floor', 'ceil', 'round']);

function tokenize(input) {
  const tokens = [];
  let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) { i += 1; continue; }
    if (/[()+\-*/,]/.test(ch)) { tokens.push({ type: ch, value: ch }); i += 1; continue; }
    if (/\d|\./.test(ch)) {
      let num = ch; i += 1;
      while (i < input.length && /[\d.]/.test(input[i])) num += input[i++];
      tokens.push({ type: 'number', value: Number(num) });
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      let id = ch; i += 1;
      while (i < input.length && /[A-Za-z0-9_]/.test(input[i])) id += input[i++];
      tokens.push({ type: 'identifier', value: id });
      continue;
    }
    throw new Error(`Unexpected token: ${ch}`);
  }
  return tokens;
}

function toRpn(tokens) {
  const output = [];
  const ops = [];

  for (let idx = 0; idx < tokens.length; idx += 1) {
    const token = tokens[idx];
    const prevType = tokens[idx - 1]?.type;
    if (token.type === 'number') {
      output.push(token);
    } else if (token.type === 'identifier') {
      const next = tokens[idx + 1];
      if (next?.type === '(' && FUNCTIONS.has(token.value)) ops.push({ type: 'function', value: token.value });
      else output.push(token);
    } else if (token.type === ',') {
      while (ops.length && ops.at(-1).type !== '(') output.push(ops.pop());
    } else if (token.type in PRECEDENCE) {
      const unaryMinus = token.type === '-' && (!prevType || ['(', ',', '+', '-', '*', '/'].includes(prevType));
      if (unaryMinus) output.push({ type: 'number', value: 0 });
      while (ops.length && PRECEDENCE[ops.at(-1).type] >= PRECEDENCE[token.type]) output.push(ops.pop());
      ops.push(token);
    } else if (token.type === '(') {
      ops.push(token);
    } else if (token.type === ')') {
      while (ops.length && ops.at(-1).type !== '(') output.push(ops.pop());
      if (!ops.length) throw new Error('Mismatched parentheses');
      ops.pop();
      if (ops.length && ops.at(-1).type === 'function') output.push(ops.pop());
    }
  }

  while (ops.length) {
    const op = ops.pop();
    if (op.type === '(') throw new Error('Mismatched parentheses');
    output.push(op);
  }
  return output;
}

function resolveIdentifier(name, context) {
  if (name === 'base') return context.base ?? 0;
  if (context.vars?.[name] != null) return context.vars[name];
  if (context.attrs?.[name] != null) return context.attrs[name];
  if (context.resources?.[name] != null) return context.resources[name];
  throw new Error(`Unknown reference: ${name}`);
}

export function evaluateFormula(formula, context) {
  const rpn = toRpn(tokenize(formula));
  const stack = [];

  for (const token of rpn) {
    if (token.type === 'number') stack.push(token.value);
    else if (token.type === 'identifier') stack.push(resolveIdentifier(token.value, context));
    else if (token.type in PRECEDENCE) {
      const b = stack.pop();
      const a = stack.pop();
      stack.push(token.type === '+' ? a + b : token.type === '-' ? a - b : token.type === '*' ? a * b : a / b);
    } else if (token.type === 'function') {
      if (token.value === 'min') { const b = stack.pop(); const a = stack.pop(); stack.push(Math.min(a, b)); }
      else if (token.value === 'max') { const b = stack.pop(); const a = stack.pop(); stack.push(Math.max(a, b)); }
      else if (token.value === 'clamp') { const c = stack.pop(); const b = stack.pop(); const a = stack.pop(); stack.push(Math.min(Math.max(a, b), c)); }
      else if (token.value === 'floor') stack.push(Math.floor(stack.pop()));
      else if (token.value === 'ceil') stack.push(Math.ceil(stack.pop()));
      else if (token.value === 'round') stack.push(Math.round(stack.pop()));
    }
  }

  if (stack.length !== 1 || Number.isNaN(stack[0])) throw new Error('Invalid formula');
  return stack[0];
}
