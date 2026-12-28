interface BookCoverProps {
  title: string;
  author: string;
  cover: [string, string];
  className?: string;
}

/**
 * Renders a CSS-gradient "book cover" so we don't depend on external images
 * or ship broken image links when a published book has no uploaded cover artwork.
 */
export default function BookCover({
  title,
  author,
  cover,
  className = ''
}: BookCoverProps) {
  const [from, to] = cover;
  return (
    <div
      className={`relative flex aspect-[3/4] w-full flex-col justify-between overflow-hidden rounded-lg p-2 pl-3.5 text-white sm:p-3 sm:pl-5 ${className}`}
      style={{
        backgroundImage: `linear-gradient(140deg, ${from} 0%, ${to} 100%)`
      }}
      aria-hidden="true"
    >
      {/* Spine highlight */}
      <span className="absolute inset-y-0 left-2 w-px bg-white/25 sm:left-3" />
      <span className="text-[8px] uppercase tracking-widest text-white/80 sm:text-[10px]">
        Circolo del Libro
      </span>
      <div>
        <p className="font-serif text-base font-bold leading-tight drop-shadow-sm sm:text-lg">
          {title}
        </p>
        <p className="mt-1 text-xs font-medium text-white/80">{author}</p>
      </div>
    </div>
  );
}
