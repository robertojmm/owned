import type { BookMatch } from '@owned/catalog-application';

export interface DemoReading {
  finishedDaysAgo?: number;
  days: number;
}

export interface DemoBook {
  isbn: string;
  match: BookMatch;
  shelf: 'owned' | 'wanted';
  formats?: ('paper' | 'ebook')[];
  readings: DemoReading[];
  rating?: number;
}

const book = (
  isbn: string,
  bookId: string,
  title: string,
  authors: string[],
  edition: BookMatch['edition'],
) => ({
  isbn,
  match: { book: { source: { provider: 'open-library', bookId }, title, authors }, edition },
});

export const DEMO_BOOKS: DemoBook[] = [
  {
    ...book('9786070714863', 'OL274505W', 'Cien años de soledad', ['Gabriel García Márquez'], {
      title: 'Cien años de soledad',
      publisher: 'Diana',
      publishedYear: 2012,
      language: 'spa',
      coverUrl: 'https://covers.openlibrary.org/b/id/12808734-M.jpg',
    }),
    shelf: 'owned',
    readings: [{ finishedDaysAgo: 300, days: 40 }],
    rating: 5,
  },
  {
    ...book('9788408163435', 'OL278437W', 'La sombra del viento', ['Carlos Ruiz Zafón'], {
      title: 'La sombra del viento',
      publisher: 'Booket',
      publishedYear: 2016,
      language: 'spa',
      coverUrl: 'https://covers.openlibrary.org/b/id/15156378-M.jpg',
    }),
    shelf: 'owned',
    readings: [{ finishedDaysAgo: 520, days: 20 }],
    rating: 4,
  },
  {
    ...book('9789681902001', 'OL14860424W', 'Rayuela', ['Julio Cortázar'], {
      title: 'Rayuela',
      publisher: 'Alfaguara',
      publishedYear: 2000,
      language: 'spa',
      coverUrl: 'https://covers.openlibrary.org/b/id/15103307-M.jpg',
    }),
    shelf: 'owned',
    readings: [],
  },
  {
    ...book('9789500428446', 'OL110971W', 'Ficciones', ['Jorge Luis Borges'], {
      title: 'Ficciones',
      publisher: 'Emecé',
      publishedYear: 2006,
      language: 'spa',
      coverUrl: 'https://covers.openlibrary.org/b/id/14553265-M.jpg',
    }),
    shelf: 'owned',
    readings: [{ finishedDaysAgo: 250, days: 12 }],
    rating: 5,
  },
  {
    ...book('9788437502267', 'OL1731119W', 'Pedro Páramo', ['Juan Rulfo'], {
      title: 'Pedro Páramo',
      publisher: 'Fondo de Cultura Económica',
      publishedYear: 1981,
      language: 'spa',
      coverUrl: 'https://covers.openlibrary.org/b/id/10626596-M.jpg',
    }),
    shelf: 'owned',
    readings: [{ finishedDaysAgo: 230, days: 3 }],
    rating: 4,
  },
  {
    ...book('9780812977714', 'OL1315149W', 'Nada', ['Carmen Laforet'], {
      title: 'Nada',
      publisher: 'Modern Library',
      publishedYear: 2008,
      language: 'spa',
      coverUrl: 'https://covers.openlibrary.org/b/id/12482868-M.jpg',
    }),
    shelf: 'owned',
    readings: [{ finishedDaysAgo: 200, days: 15 }],
    rating: 4,
  },
  {
    ...book('9788466363402', 'OL893414W', 'Dune', ['Frank Herbert'], {
      title: 'Dune',
      publisher: 'Penguin Random House Grupo Editorial',
      publishedYear: 2024,
      language: 'spa',
      coverUrl: 'https://covers.openlibrary.org/b/id/15278237-M.jpg',
    }),
    shelf: 'owned',
    formats: ['paper', 'ebook'],
    readings: [
      { finishedDaysAgo: 400, days: 30 },
      { finishedDaysAgo: 20, days: 25 },
    ],
    rating: 5,
  },
  {
    ...book('9788419260154', 'OL1168083W', '1984', ['George Orwell'], {
      title: '1984',
      publisher: 'Nova',
      publishedYear: 2023,
      language: 'spa',
      coverUrl: 'https://covers.openlibrary.org/b/id/15256133-M.jpg',
    }),
    shelf: 'owned',
    readings: [{ finishedDaysAgo: 600, days: 10 }],
    rating: 5,
  },
  {
    ...book('9788415083696', 'OL34810920W', 'Orgullo y prejuicio', ['Jane Austen'], {
      title: 'Orgullo y prejuicio',
      publisher: 'Albor Libros',
      publishedYear: 2017,
      language: 'spa',
      coverUrl: 'https://covers.openlibrary.org/b/id/13745414-M.jpg',
    }),
    shelf: 'owned',
    readings: [{ finishedDaysAgo: 170, days: 25 }],
    rating: 3,
  },
  {
    ...book('9788418008122', 'OL26382038W', 'Crimen y castigo', ['Fiódor Dostoyevski'], {
      title: 'Crimen y Castigo',
      publisher: 'Editorial Alma',
      publishedYear: 2021,
      language: 'spa',
      coverUrl: 'https://covers.openlibrary.org/b/id/15159527-M.jpg',
    }),
    shelf: 'owned',
    readings: [{ finishedDaysAgo: 140, days: 55 }],
    rating: 4,
  },
  {
    ...book('9788418797453', 'OL34766796W', 'El Principito', ['Antoine de Saint-Exupéry'], {
      title: 'El Principito',
      publisher: 'Salamandra Infantil y Juvenil',
      publishedYear: 2022,
      language: 'spa',
      coverUrl: 'https://covers.openlibrary.org/b/id/15108349-M.jpg',
    }),
    shelf: 'owned',
    readings: [{ finishedDaysAgo: 130, days: 1 }],
    rating: 5,
  },
  {
    ...book('9781681419770', 'OL34846440W', 'Matar a un ruiseñor', ['Harper Lee'], {
      title: 'Matar a un ruiseñor',
      publisher: 'Dreamscape Media',
      publishedYear: 2015,
      coverUrl: 'https://covers.openlibrary.org/b/id/13628885-M.jpg',
    }),
    shelf: 'owned',
    readings: [{ finishedDaysAgo: 450, days: 18 }],
    rating: 4,
  },
  {
    ...book('9788490667071', 'OL34822085W', 'Tokio blues', ['Haruki Murakami'], {
      title: 'Tokio blues',
      publisher: 'Maxi-Tusquets',
      publishedYear: 2019,
      coverUrl: 'https://covers.openlibrary.org/b/id/13589200-M.jpg',
    }),
    shelf: 'owned',
    formats: ['ebook'],
    readings: [{ finishedDaysAgo: 110, days: 14 }],
    rating: 3,
  },
  {
    ...book('9788483103456', 'OL26387829W', 'Patria', ['Fernando Aramburu'], {
      title: 'Patria',
      publisher: 'Tusquets',
      publishedYear: 2016,
      language: 'spa',
      coverUrl: 'https://covers.openlibrary.org/b/id/8179747-M.jpg',
    }),
    shelf: 'owned',
    readings: [{ finishedDaysAgo: 80, days: 30 }],
    rating: 4,
  },
  {
    ...book('9788432220630', 'OL857544W', 'La ciudad y los perros', ['Mario Vargas Llosa'], {
      title: 'La ciudad y los perros',
      publisher: 'Seix Barral',
      publishedYear: 1985,
      language: 'spa',
      coverUrl: 'https://covers.openlibrary.org/b/id/12518806-M.jpg',
    }),
    shelf: 'owned',
    readings: [],
  },
  {
    ...book('9789686941210', 'OL617847W', 'El túnel', ['Ernesto Sabato'], {
      title: 'El túnel',
      publisher: 'Seix Barral',
      publishedYear: 1986,
      language: 'spa',
      coverUrl: 'https://covers.openlibrary.org/b/id/15240000-M.jpg',
    }),
    shelf: 'owned',
    readings: [{ finishedDaysAgo: 60, days: 4 }],
    rating: 4,
  },
  {
    ...book('9780525566267', 'OL81613W', 'It', ['Stephen King'], {
      title: 'It',
      publisher: 'Vintage Español',
      publishedYear: 2019,
      language: 'spa',
      coverUrl: 'https://covers.openlibrary.org/b/id/14655624-M.jpg',
    }),
    shelf: 'owned',
    readings: [{ finishedDaysAgo: 500, days: 45 }],
    rating: 3,
  },
  {
    ...book('9788499926223', 'OL17075811W', 'Sapiens', ['Yuval Noah Harari'], {
      title: 'Sapiens',
      publisher: 'Debate',
      publishedYear: 2015,
      language: 'spa',
      coverUrl: 'https://covers.openlibrary.org/b/id/7387235-M.jpg',
    }),
    shelf: 'owned',
    formats: ['ebook'],
    readings: [{ finishedDaysAgo: 40, days: 21 }],
    rating: 4,
  },
  {
    ...book('9789700750064', 'OL35091705W', 'La Metamorfosis', ['Franz Kafka'], {
      title: 'La metamorfosis',
      publisher: 'Editorial Porrúa',
      publishedYear: 2004,
      coverUrl: 'https://covers.openlibrary.org/b/id/14565224-M.jpg',
    }),
    shelf: 'owned',
    readings: [{ finishedDaysAgo: 35, days: 2 }],
    rating: 4,
  },
  {
    ...book(
      '9788476726174',
      'OL450063W',
      'Frankenstein; or, The Modern Prometheus',
      ['Mary Shelley'],
      {
        title: 'Frankenstein o El moderno Prometeo',
        publisher: 'Edicomunicación',
        publishedYear: 1994,
        language: 'spa',
        coverUrl: 'https://covers.openlibrary.org/b/id/15093555-M.jpg',
      },
    ),
    shelf: 'owned',
    readings: [{ finishedDaysAgo: 380, days: 12 }],
    rating: 4,
  },
  {
    ...book('9788401421105', 'OL103123W', 'Fahrenheit 451', ['Ray Bradbury'], {
      title: 'Fahrenheit 451',
      publisher: 'Plaza & Janés',
      publishedYear: 1985,
      language: 'spa',
      coverUrl: 'https://covers.openlibrary.org/b/id/10720584-M.jpg',
    }),
    shelf: 'wanted',
    readings: [],
  },
  {
    ...book('9786073139113', 'OL26382672W', 'Ensayo sobre la ceguera', ['José Saramago'], {
      title: 'Ensayo sobre la ceguera',
      publisher: 'Debolsillo',
      publishedYear: 2015,
      coverUrl: 'https://covers.openlibrary.org/b/id/12329495-M.jpg',
    }),
    shelf: 'wanted',
    readings: [],
  },
  {
    ...book('9788445074855', 'OL27482W', 'The Hobbit', ['J.R.R. Tolkien'], {
      title: 'El Hobbit',
      publisher: 'Minotauro',
      publishedYear: 2013,
      language: 'spa',
      coverUrl: 'https://covers.openlibrary.org/b/id/14831764-M.jpg',
    }),
    shelf: 'owned',
    readings: [
      { finishedDaysAgo: 700, days: 14 },
      { finishedDaysAgo: 95, days: 10 },
    ],
    rating: 5,
  },
  {
    ...book('9788497599245', 'OL46125W', 'Foundation', ['Isaac Asimov'], {
      title: 'Fundación',
      publisher: 'Plaza & Janés',
      publishedYear: 2006,
      language: 'spa',
      coverUrl: 'https://covers.openlibrary.org/b/id/5277633-M.jpg',
    }),
    shelf: 'owned',
    readings: [{ days: 12 }],
  },
  {
    ...book('9780451166890', 'OL1914022W', 'The Pillars of the Earth', ['Ken Follett'], {
      title: 'Pillars of the Earth',
      publisher: 'New American Library',
      publishedYear: 1990,
      language: 'eng',
      coverUrl: 'https://covers.openlibrary.org/b/id/9155983-M.jpg',
    }),
    shelf: 'wanted',
    readings: [],
  },
  {
    ...book(
      '9788478885619',
      'OL82563W',
      "Harry Potter and the Philosopher's Stone",
      ['J. K. Rowling'],
      {
        title: 'Harry Potter y la piedra filosofal',
        publisher: 'Emecé Editores',
        publishedYear: 2000,
        language: 'spa',
        coverUrl: 'https://covers.openlibrary.org/b/id/14925450-M.jpg',
      },
    ),
    shelf: 'wanted',
    readings: [],
  },
  {
    ...book('9788433947666', 'OL20883297W', 'Klara and the Sun', ['Kazuo Ishiguro'], {
      title: 'Klara y el Sol',
      publisher: 'Anagrama',
      publishedYear: 2025,
      language: 'spa',
      coverUrl: 'https://covers.openlibrary.org/b/id/15239691-M.jpg',
    }),
    shelf: 'wanted',
    readings: [],
  },
  {
    ...book('9788439209010', 'OL29983W', 'Little Women', ['Louisa May Alcott'], {
      title: 'Mujercitas',
      publisher: 'Everest De Ediciones Y Distribucion',
      publishedYear: 2001,
      language: 'spa',
      coverUrl: 'https://covers.openlibrary.org/b/id/12812511-M.jpg',
    }),
    shelf: 'wanted',
    readings: [],
  },
  {
    ...book('9788497596671', 'OL893461W', 'Dune Messiah', ['Frank Herbert'], {
      title: 'El mesías de Dune',
      publisher: 'Debolsillo',
      publishedYear: 2003,
      language: 'spa',
      coverUrl: 'https://covers.openlibrary.org/b/id/5277575-M.jpg',
    }),
    shelf: 'owned',
    readings: [{ finishedDaysAgo: 8, days: 6 }],
    rating: 4,
  },
  {
    ...book(
      '9788437622095',
      'OL34754182W',
      'Don Quijote de la Mancha',
      ['Miguel de Cervantes Saavedra'],
      {
        title: 'Don Quijote de la Mancha',
        publisher: 'Ediciones Cátedra',
        publishedYear: 2005,
        language: 'spa',
        coverUrl: 'https://covers.openlibrary.org/b/id/13983034-M.jpg',
      },
    ),
    shelf: 'owned',
    readings: [],
  },
];
