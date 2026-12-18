import { OwnershipPanel } from '../../collection/components/ownership-panel';
import type { ShelfBook } from '../../collection/types';
import { BookHero } from './book-hero';

interface KeptBookProps {
  userId: string;
  book: ShelfBook;
  bookId?: string;
  isbn?: string;
}

export function KeptBook({ userId, book, bookId, isbn }: KeptBookProps) {
  const title = book.title ?? '';
  const entry = book.entries.find(entry => entry.isbn === isbn);

  return (
    <div className="flex flex-col gap-[18px]">
      <BookHero
        title={title}
        authors={book.authors}
        coverUrl={book.coverUrl}
        details={[entry?.publisher, entry?.publishedYear]}
      >
        {isbn && <span className="text-[13px] text-muted tabular-nums">ISBN {isbn}</span>}
      </BookHero>
      <OwnershipPanel
        userId={userId}
        book={{ bookId, isbn }}
        label={{ title, coverUrl: book.coverUrl }}
        canChooseEdition={false}
      />
    </div>
  );
}
