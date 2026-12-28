// Finds sentences that are split across inline elements (an <em> or a link in the middle of a heading or paragraph)
// so they can be translated as one sentence, in the right word order, instead of piece by piece.

export const SKIP = 'script,style,noscript,code,pre,svg,textarea,select,[data-no-translate],[translate="no"],.mermaid-src'

const INLINE = /^(EM|STRONG|A|SPAN|B|I|SMALL|MARK|SUB|SUP|U|CITE|ABBR|TIME|LABEL)$/
const hasLetter = (text: string) => /\p{L}/u.test(text)

export type Group = { nodes: Text[]; key: string }

function isInline(el: Element) {
  return INLINE.test(el.tagName)
}

function gather(el: Element, out: Text[]) {
  for (const child of Array.from(el.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) {
      if ((child as Text).data.trim()) out.push(child as Text)
    } else if (child.nodeType === Node.ELEMENT_NODE && isInline(child as Element)) gather(child as Element, out)
  }
}

export function keyFor(nodes: Text[]) {
  return nodes.map((node, i) => `{${i}}${node.data.trim().replace(/\s+/g, ' ')}{/${i}}`).join(' ')
}

export function findGroups(root: Node): Group[] {
  const scope = root.nodeType === Node.TEXT_NODE ? root.parentElement : (root as Element)
  if (!scope) return []
  const blocks = new Set<Element>()
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT)
  let node = walker.nextNode()
  while (node) {
    const parent = node.parentElement
    if (parent && !parent.closest(SKIP) && hasLetter((node as Text).data)) {
      let block: Element = parent
      while (isInline(block) && block.parentElement) block = block.parentElement
      blocks.add(block)
    }
    node = walker.nextNode()
  }

  const groups: Group[] = []
  for (const block of blocks) {
    const nodes: Text[] = []
    gather(block, nodes)
    if (nodes.length < 2 || nodes.length > 12) continue
    const direct = nodes.filter((n) => n.parentElement === block && hasLetter(n.data)).length
    if (direct === 0) continue // links or labels side by side, not a sentence
    if (nodes.some((n) => !hasLetter(n.data) && /[·|•]/.test(n.data))) continue // a row of tags
    if (Array.from(block.querySelectorAll(SKIP)).some((el) => el.textContent?.trim())) continue
    groups.push({ nodes, key: keyFor(nodes) })
  }
  return groups
}
