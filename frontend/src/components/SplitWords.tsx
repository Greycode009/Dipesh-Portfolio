/**
 * Text broken into words that rise out of a mask when scrolled to. Split here
 * rather than by a script editing the DOM, which React would then overwrite.
 */
export default function SplitWords({ text }: { text: string }) {
  return (
    <span data-split>
      {text.split(/\s+/).map((word, index) => (
        <span key={`${word}-${index}`}>
          {index > 0 && ' '}
          <span className="-mb-[0.2em] inline-block overflow-hidden pb-[0.2em] align-bottom">
            <span className="inline-block" data-word>
              {word}
            </span>
          </span>
        </span>
      ))}
    </span>
  );
}
