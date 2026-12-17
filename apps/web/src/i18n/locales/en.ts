import type { Translations } from './es';

export const en: Translations = {
  language: {
    label: 'Language',
    es: 'Español',
    en: 'English',
  },
  home: {
    tagline: 'Know whether you already own a book, before buying it again.',
  },
  common: {
    retry: 'Retry',
  },
  books: {
    searchTitle: 'Which book are you after?',
    searchPlaceholder: 'Title, author or ISBN',
    search: 'Search',
    searching: 'Searching…',
    looking: 'Looking for the book…',
    noResults: 'We found no books for “{{text}}”.',
    tooShort: 'Write at least two letters.',
    wrongIsbn: 'That ISBN is not right. Check the digits.',
    searchAnother: 'Search another book',
    originalTitle: 'Original title: {{title}}',
    publisher: 'Publisher',
    year: 'Year',
    language: 'Language',
    problems: {
      notFound: {
        title: "We don't know this ISBN",
        hint: 'The book may still show up if you search it by its title.',
      },
      unavailable: {
        title: "We can't look it up right now",
        hint: 'The catalog we get the details from is not answering, or has too many requests. Try in a few seconds.',
      },
      wrongIsbn: {
        title: 'This ISBN is not right',
        hint: 'Check that every digit is correct.',
      },
      unexpected: {
        title: 'Something went wrong',
        hint: 'Check your connection and try again.',
      },
    },
  },
  collection: {
    title: 'In your collection',
    checking: 'Checking your collection…',
    checkFailed: "We couldn't check whether you own it",
    ownership: {
      'this-edition': 'You already own it',
      'unknown-edition': 'You own this book',
      'another-edition': 'You own another edition',
      'not-owned': "You don't own it",
    },
    unknownEditionHint: "We don't know in which edition: it may be this one.",
    otherEditions: 'In your collection: ISBN {{isbns}}',
    alsoOwned: 'You also own: ISBN {{isbns}}',
    isWanted: 'It is on your wish list.',
    own: 'Add to my collection',
    ownThisEdition: 'Add this edition',
    disown: 'Remove from my collection',
    want: 'I want it',
    wantThisEdition: 'I want this edition',
    unwant: "I don't want it any more",
    changeFailed: "The change couldn't be saved. Please try again.",
  },
  scanner: {
    scan: 'Scan a book',
    scanAnother: 'Scan another',
    title: 'Scan the barcode',
    starting: 'Opening the camera…',
    hint: 'Point at the barcode on the back cover.',
    otherBarcode: 'That barcode is not from a book. Look for the one starting with 978 or 979.',
    writeInstead: 'Write the ISBN or the title',
    problems: {
      denied: {
        title: "We aren't allowed to use the camera",
        hint: 'Allow it in the settings of the browser and try again, or write the ISBN.',
      },
      noCamera: {
        title: 'We found no camera',
        hint: 'You can also write the ISBN, which is next to the barcode.',
      },
      busy: {
        title: 'The camera is busy',
        hint: 'Close other apps that may be using it and try again.',
      },
      unexpected: {
        title: 'The scanner has failed',
        hint: 'Try again, or write the ISBN.',
      },
    },
  },
  auth: {
    signIn: 'Sign in',
    signUp: 'Sign up',
    signOut: 'Sign out',
    signInTitle: 'Sign in to your account',
    signUpTitle: 'Create your account',
    noAccount: "Don't have an account yet?",
    haveAccount: 'Already have an account?',
    username: 'Username',
    usernameHint: '3 to 20 letters, digits or underscores.',
    password: 'Password',
    passwordHint:
      "At least 8 characters. We don't ask for an email, so we can't recover it: keep it safe.",
    privacyNote:
      'We only keep your username and a hash of your password, never the password itself. We use a cookie to keep you signed in and, to stop bots, a hash of your IP for 24 hours.',
    repeatPassword: 'Repeat the password',
    errors: {
      passwordsDiffer: "The passwords don't match.",
      usernameTaken: 'That username is already taken.',
      invalidUsername: 'The username must have 3 to 20 letters, digits or underscores.',
      invalidPassword: 'The password must have between 8 and 128 characters.',
      wrongCredentials: 'Wrong username or password.',
      tooManySignUps:
        'Too many accounts have been created from your network today. Try again tomorrow.',
      tooManyAttempts: 'Too many attempts. Wait a little and try again.',
      unexpected: 'Something went wrong. Please try again.',
    },
  },
};
