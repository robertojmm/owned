import type { Migration } from 'kysely/migration';

import * as betterAuth from './001_better_auth';
import * as adminAccount from './002_admin_account';
import * as catalog from './003_catalog';
import * as collection from './004_collection';
import * as editionsFetchedAt from './005_editions_fetched_at';
import * as manualBooks from './006_manual_books';
import * as collectionLabels from './007_collection_labels';
import * as sync from './008_sync';
import * as uniqueEntries from './009_unique_entries';
import * as readings from './010_readings';
import * as wishListShares from './011_wish_list_shares';
import * as catalogInformation from './012_catalog_information';
import * as readerProfiles from './013_reader_profiles';
import * as reviews from './014_reviews';
import * as recoveryCodes from './015_recovery_codes';
import * as adminActions from './016_admin_actions';
import * as reviewReports from './017_review_reports';
import * as processedOperationsAge from './018_processed_operations_age';
import * as follows from './019_follows';
import * as reviewVotes from './020_review_votes';
import * as readingGoals from './021_reading_goals';
import * as notifications from './022_notifications';
import * as readingProgress from './023_reading_progress';
import * as takedownReasons from './024_takedown_reasons';
import * as catalogSuggestions from './025_catalog_suggestions';
import * as bookProposals from './026_book_proposals';
import * as bookDescriptions from './027_book_descriptions';
import * as borrowedCovers from './028_borrowed_covers';
import * as invitations from './029_invitations';
import * as chosenCovers from './030_chosen_covers';
import * as ownedFormats from './031_owned_formats';

/** Listed here, rather than read from the disk, because Vercel only deploys the files we import. */
export const MIGRATIONS: Record<string, Migration> = {
  '001_better_auth': betterAuth,
  '002_admin_account': adminAccount,
  '003_catalog': catalog,
  '004_collection': collection,
  '005_editions_fetched_at': editionsFetchedAt,
  '006_manual_books': manualBooks,
  '007_collection_labels': collectionLabels,
  '008_sync': sync,
  '009_unique_entries': uniqueEntries,
  '010_readings': readings,
  '011_wish_list_shares': wishListShares,
  '012_catalog_information': catalogInformation,
  '013_reader_profiles': readerProfiles,
  '014_reviews': reviews,
  '015_recovery_codes': recoveryCodes,
  '016_admin_actions': adminActions,
  '017_review_reports': reviewReports,
  '018_processed_operations_age': processedOperationsAge,
  '019_follows': follows,
  '020_review_votes': reviewVotes,
  '021_reading_goals': readingGoals,
  '022_notifications': notifications,
  '023_reading_progress': readingProgress,
  '024_takedown_reasons': takedownReasons,
  '025_catalog_suggestions': catalogSuggestions,
  '026_book_proposals': bookProposals,
  '027_book_descriptions': bookDescriptions,
  '028_borrowed_covers': borrowedCovers,
  '029_invitations': invitations,
  '030_chosen_covers': chosenCovers,
  '031_owned_formats': ownedFormats,
};
