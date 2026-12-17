import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router';

import { Home } from './home/home';

const BookPage = lazy(() => import('./books/book-page'));
const EditionPage = lazy(() => import('./books/edition-page'));
const NewBookPage = lazy(() => import('./books/new-book-page'));
const ScanPage = lazy(() => import('./scanner/scan-page'));
const SignIn = lazy(() => import('./auth/sign-in'));
const SignUp = lazy(() => import('./auth/sign-up'));

export function App() {
  return (
    <Suspense>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/books/new" element={<NewBookPage />} />
        <Route path="/books/:isbn" element={<EditionPage />} />
        <Route path="/books/by-id/:id" element={<BookPage />} />
        <Route path="/books/:provider/:bookId" element={<BookPage />} />
        <Route path="/scan" element={<ScanPage />} />
        <Route path="/sign-in" element={<SignIn />} />
        <Route path="/sign-up" element={<SignUp />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
