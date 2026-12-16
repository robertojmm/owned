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
