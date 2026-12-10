/**
 * Chek shablonlari uchun kichik shablon tili (Handlebars’ga o‘xshash, lekin kodi bajarilmaydi):
 *   {{path}}  — qiymat (HTML’dan tozalangan),   {{{path}}} — xom HTML
 *   {{#if path}}…{{else}}…{{/if}},  {{#unless path}}…{{/unless}}
 *   {{#each items}}…{{/each}}  — ichida {{name}}, {{qty}}, {{@first}}, {{@last}}, {{../store.name}}
 *   Yordamchilar: {{qr path}}, {{qr "matn" 50}}, {{barcode path}}, {{date "DD.MM.YYYY"}}, {{upper path}}, {{lower path}}
 * To‘liq qo‘llanma: docs/receipt-editor.md
 */
import { barcodeSvg } from "./barcode"
import { escapeHtml } from "./escape"
import { formatDate } from "./format-date"
import { qrSvg } from "./qr"

export type Ctx = Record<string, unknown>

export { escapeHtml }

type Node =
  | { t: "text"; v: string }
  | { t: "var"; expr: string; raw: boolean }
  | { t: "if"; expr: string; neg: boolean; yes: Node[]; no: Node[] }
  | { t: "each"; expr: string; body: Node[]; empty: Node[] }

const TAG = /\{\{\{\s*([\s\S]+?)\s*\}\}\}|\{\{\s*([\s\S]+?)\s*\}\}/g

function parse(src: string): Node[] {
  const root: Node[] = []
  const stack: { node: Node | null; list: Node[]; kind: string }[] = [{ node: null, list: root, kind: "root" }]
  const top = () => stack[stack.length - 1]
  let last = 0
  for (const m of src.matchAll(TAG)) {
    if (m.index! > last) top().list.push({ t: "text", v: src.slice(last, m.index) })
    last = m.index! + m[0].length
    if (m[1] !== undefined) {
      top().list.push({ t: "var", expr: m[1], raw: true })
      continue
    }
    const tag = m[2]
    if (tag.startsWith("!")) continue // izoh
    let mm: RegExpMatchArray | null
    if ((mm = tag.match(/^#(if|unless)\s+(.+)$/))) {
      const n: Node = { t: "if", expr: mm[2].trim(), neg: mm[1] === "unless", yes: [], no: [] }
      top().list.push(n)
      stack.push({ node: n, list: n.yes, kind: "if" })
    } else if ((mm = tag.match(/^#each\s+(.+)$/))) {
      const n: Node = { t: "each", expr: mm[1].trim(), body: [], empty: [] }
      top().list.push(n)
      stack.push({ node: n, list: n.body, kind: "each" })
    } else if (tag === "else") {
      const f = top()
      if (f.node?.t === "if") f.list = f.node.no
      else if (f.node?.t === "each") f.list = f.node.empty
    } else if (/^\/(if|unless|each)$/.test(tag)) {
      if (stack.length > 1) stack.pop()
    } else {
      top().list.push({ t: "var", expr: tag, raw: false })
    }
  }
  if (last < src.length) top().list.push({ t: "text", v: src.slice(last) })
  return root
}

/** Qiymatni yo‘l bo‘yicha topadi: ichki doiradan tashqi tomonga. `../x` — bir pog‘ona yuqori. */
function lookup(scopes: Ctx[], path: string): unknown {
  let i = scopes.length - 1
  while (path.startsWith("../")) {
    path = path.slice(3)
    i = Math.max(0, i - 1)
  }
  if (path === "this" || path === ".") return scopes[i]
  const parts = path.replace(/^this\./, "").split(".")
  for (let s = i; s >= 0; s--) {
    let v: unknown = scopes[s]
    let ok = true
    for (const p of parts) {
      if (v && typeof v === "object" && p in (v as Ctx)) v = (v as Ctx)[p]
      else {
        ok = false
        break
      }
    }
    if (ok) return v
  }
  return undefined
}

/** Argumentlar: "matn", raqam, yoki yo‘l */
function args(expr: string, scopes: Ctx[]) {
  const out: unknown[] = []
  for (const m of expr.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)) {
    if (m[1] !== undefined) out.push(m[1])
    else if (m[2] !== undefined) out.push(m[2])
    else if (/^-?\d+(\.\d+)?$/.test(m[3])) out.push(Number(m[3]))
    else out.push(lookup(scopes, m[3]))
  }
  return out
}

const truthy = (v: unknown) => (Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null && v !== false && v !== "" && v !== 0 && v !== "0")

function evalVar(expr: string, scopes: Ctx[], raw: boolean): string {
  const [head, ...rest] = expr.split(/\s+/)
  const restExpr = expr.slice(head.length).trim()
  const str = (v: unknown) => (v === undefined || v === null ? "" : String(v))
  switch (head) {
    case "qr": {
      const [data, size] = args(restExpr, scopes)
      return qrSvg(str(data), typeof size === "number" ? size : 45)
    }
    case "barcode": {
      const [data, height] = args(restExpr, scopes)
      return barcodeSvg(str(data), typeof height === "number" ? height : 60, true)
    }
    case "date": {
      const [fmt] = args(restExpr, scopes)
      const d = lookup(scopes, "receipt.createdAt")
      return escapeHtml(formatDate(str(d) || new Date().toISOString(), str(fmt) || "DD.MM.YYYY"))
    }
    case "upper":
      return escapeHtml(str(args(restExpr, scopes)[0]).toLocaleUpperCase("uz"))
    case "lower":
      return escapeHtml(str(args(restExpr, scopes)[0]).toLocaleLowerCase("uz"))
  }
  void rest
  const v = str(lookup(scopes, expr))
  return raw ? v : escapeHtml(v)
}

function run(nodes: Node[], scopes: Ctx[]): string {
  let out = ""
  for (const n of nodes) {
    if (n.t === "text") out += n.v
    else if (n.t === "var") out += evalVar(n.expr, scopes, n.raw)
    else if (n.t === "if") {
      const v = truthy(lookup(scopes, n.expr))
      out += run(v !== n.neg ? n.yes : n.no, scopes)
    } else {
      const list = lookup(scopes, n.expr)
      if (Array.isArray(list) && list.length) {
        list.forEach((item, i) => {
          const scope = { ...(typeof item === "object" ? (item as Ctx) : { this: item }), "@index": i, "@first": i === 0, "@last": i === list.length - 1 }
          out += run(n.body, [...scopes, scope])
        })
      } else out += run(n.empty, scopes)
    }
  }
  return out
}

export function renderTemplateString(src: string, ctx: Ctx) {
  return run(parse(src), [ctx])
}
