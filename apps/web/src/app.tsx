import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router';

import { Home } from './home/home';
import { UpdateNotice } from './pwa/update-notice';
import { Synchronisation } from './sync/synchronisation';

const AboutPage = lazy(() => import('./about/about-page'));
const LegalPage = lazy(() => import('./legal/legal-page'));
const InviteFriendPage = lazy(() => import('./invitations/invite-friend-page'));
const InvitePage = lazy(() => import('./invitations/invite-page'));
const AccountPage = lazy(() => import('./account/account-page'));
const NotificationsPage = lazy(() => import('./notifications/notifications-page'));
const AdminPage = lazy(() => import('./admin/admin-page'));
const ReviewPage = lazy(() => import('./curation/review-page'));
const BookPage = lazy(() => import('./books/book-page'));
const EditBookPage = lazy(() => import('./books/edit-book-page'));
const EditionPage = lazy(() => import('./books/edition-page'));
const MorePage = lazy(() => import('./more/more-page'));
const NewBookPage = lazy(() => import('./books/new-book-page'));
const PendingPage = lazy(() => import('./collection/pending-page'));
const ProfilePage = lazy(() => import('./profile/profile-page'));
const ReadersPage = lazy(() => import('./social/readers-page'));
const RecoverPage = lazy(() => import('./account/recover-page'));
const RecoveryCodePage = lazy(() => import('./account/recovery-code-page'));
const PublicProfilePage = lazy(() => import('./profile/public-profile-page'));
const ScanPage = lazy(() => import('./scanner/scan-page'));
const ShelfPage = lazy(() => import('./collection/shelf-page'));
const SharedWishListPage = lazy(() => import('./sharing/shared-wish-list-page'));
const SignIn = lazy(() => import('./auth/sign-in'));
const SignUp = lazy(() => import('./auth/sign-up'));
const YearInReviewPage = lazy(() => import('./profile/year-in-review-page'));

export function App() {
  return (
    <Suspense>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/books/new" element={<NewBookPage />} />
        <Route path="/books/:isbn" element={<EditionPage />} />
        <Route path="/books/by-id/:id" element={<BookPage />} />
        <Route path="/books/by-id/:id/edit" element={<EditBookPage />} />
        <Route path="/books/:provider/:bookId" element={<BookPage />} />
        <Route path="/owned" element={<ShelfPage list="owned" />} />
        <Route path="/wanted" element={<ShelfPage list="wanted" />} />
        <Route path="/pending" element={<PendingPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/legal" element={<LegalPage />} />
        <Route path="/invite/:code" element={<InvitePage />} />
        <Route path="/invite-friend" element={<InviteFriendPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/review" element={<ReviewPage />} />
        <Route path="/account/recovery-code" element={<RecoveryCodePage />} />
        <Route path="/more" element={<MorePage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/readers" element={<ReadersPage />} />
        <Route path="/recover" element={<RecoverPage />} />
        <Route path="/scan" element={<ScanPage />} />
        <Route path="/sign-in" element={<SignIn />} />
        <Route path="/sign-up" element={<SignUp />} />
        <Route path="/u/:username" element={<PublicProfilePage />} />
        <Route path="/u/:username/year/:year" element={<YearInReviewPage />} />
        <Route path="/w/:token" element={<SharedWishListPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <UpdateNotice />
      <Synchronisation />
    </Suspense>
  );
}
