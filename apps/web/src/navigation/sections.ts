export type Section =
  | 'home'
  | 'owned'
  | 'wanted'
  | 'more'
  | 'many'
  | 'manual'
  | 'pending'
  | 'readers'
  | 'notifications'
  | 'admin';

export function sectionOf(pathname: string, search: string): Section | undefined {
  if (pathname === '/scan') {
    return new URLSearchParams(search).get('mode') === 'many' ? 'many' : undefined;
  }
  if (pathname === '/owned' || pathname === '/wanted' || pathname === '/more') {
    return pathname === '/owned' ? 'owned' : pathname === '/wanted' ? 'wanted' : 'more';
  }
  if (pathname === '/profile' || pathname === '/about' || pathname === '/account') {
    return 'more';
  }
  if (pathname === '/admin') {
    return 'admin';
  }
  if (pathname === '/readers') {
    return 'readers';
  }
  if (pathname === '/notifications') {
    return 'notifications';
  }
  if (pathname === '/pending') {
    return 'pending';
  }
  if (pathname === '/books/new') {
    return 'manual';
  }

  return pathname === '/' || pathname.startsWith('/books/') ? 'home' : undefined;
}

export function tabOf(
  section: Section | undefined,
): 'home' | 'owned' | 'wanted' | 'more' | undefined {
  if (
    section === 'many' ||
    section === 'manual' ||
    section === 'pending' ||
    section === 'readers' ||
    section === 'notifications' ||
    section === 'admin'
  ) {
    return 'more';
  }

  return section;
}
