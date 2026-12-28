type Block =
  | { kind: 'paragraph'; lines: string[] }
  | { kind: 'list'; items: string[] }
  | { kind: 'quote'; lines: string[] }

// The assistant answers in a small markdown subset: paragraphs, "- " bullets, "> " quotes
// and **bold** labels. Parsing it here keeps every answer readable without a markdown engine.
function parseBlocks(text: string): Block[] {
  const blocks: Block[] = []
  let current: Block | null = null

  function flush() {
    if (current) blocks.push(current)
    current = null
  }

  for (const rawLine of text.replace(/\r\n/g, '\n').split('\n')) {
    const line = rawLine.trimEnd()

    if (!line.trim()) {
      flush()
      continue
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const item = line.replace(/^\s*[-*]\s+/, '')
      if (current?.kind === 'list') current.items.push(item)
      else {
        flush()
        current = { kind: 'list', items: [item] }
      }
      continue
    }

    if (/^\s*>\s?/.test(line)) {
      const content = line.replace(/^\s*>\s?/, '')
      if (current?.kind === 'quote') current.lines.push(content)
      else {
        flush()
        current = { kind: 'quote', lines: [content] }
      }
      continue
    }

    if (current?.kind === 'paragraph') current.lines.push(line)
    else {
      flush()
      current = { kind: 'paragraph', lines: [line] }
    }
  }

  flush()
  return blocks
}

function Inline({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/(\*\*[^*]+\*\*)/g)
        .filter(Boolean)
        .map((part, index) =>
          part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
            <strong key={index} className="font-medium text-foreground">
              {part.slice(2, -2)}
            </strong>
          ) : (
            <span key={index}>{part}</span>
          ),
        )}
    </>
  )
}

export function AnswerText({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-3 text-[0.8125rem] leading-[1.6] text-foreground/85">
      {parseBlocks(text).map((block, index) => {
        if (block.kind === 'list') {
          return (
            <ul key={index} className="flex flex-col gap-2">
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex} className="flex gap-2.5">
                  <span aria-hidden className="mt-[0.45rem] size-1.5 shrink-0 rounded-full bg-primary/80" />
                  <span className="min-w-0 text-pretty">
                    <Inline text={item} />
                  </span>
                </li>
              ))}
            </ul>
          )
        }

        if (block.kind === 'quote') {
          return (
            <blockquote
              key={index}
              className="border-l-2 border-primary/45 pl-3 font-serif text-[0.9375rem] italic leading-[1.5] text-foreground/85"
            >
              <Inline text={block.lines.join(' ')} />
            </blockquote>
          )
        }

        return (
          <p key={index} className="whitespace-pre-wrap text-pretty">
            <Inline text={block.lines.join('\n')} />
          </p>
        )
      })}
    </div>
  )
}
