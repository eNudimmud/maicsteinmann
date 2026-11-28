import { renderMarkdown } from "../markdown";

export function FaqList({ items, openFirst = false }: { items: { id: string; question: string; answer: string }[]; openFirst?: boolean }) {
  return (
    <div className="faq">
      {items.map((item, index) => (
        <details key={item.id} open={openFirst && index === 0}>
          <summary>{item.question}</summary>
          <div className="faq-panel">
            <div dangerouslySetInnerHTML={{ __html: renderMarkdown(item.answer) }} />
          </div>
        </details>
      ))}
    </div>
  );
}
