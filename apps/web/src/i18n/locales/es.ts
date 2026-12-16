export const es = {
  language: {
    label: 'Idioma',
    es: 'Español',
    en: 'English',
  },
  home: {
    tagline: 'Comprueba si ya tienes un libro antes de volver a comprarlo.',
  },
  auth: {
    signIn: 'Entrar',
    signUp: 'Crear cuenta',
    signOut: 'Salir',
    signInTitle: 'Entra en tu cuenta',
    signUpTitle: 'Crea tu cuenta',
    noAccount: '¿Aún no tienes cuenta?',
    haveAccount: '¿Ya tienes cuenta?',
    username: 'Nombre de usuario',
    usernameHint: 'De 3 a 20 letras, números o guiones bajos.',
    password: 'Contraseña',
    passwordHint:
      'Al menos 8 caracteres. No pedimos correo, así que no podremos recuperarla: guárdala bien.',
    privacyNote:
      'Solo guardamos tu nombre de usuario y un hash de tu contraseña, nunca la contraseña. Usamos una cookie para mantener tu sesión y, para frenar a los bots, un hash de tu IP durante 24 horas.',
    repeatPassword: 'Repite la contraseña',
    errors: {
      passwordsDiffer: 'Las contraseñas no coinciden.',
      usernameTaken: 'Ese nombre de usuario ya está cogido.',
      invalidUsername: 'El nombre de usuario debe tener de 3 a 20 letras, números o guiones bajos.',
      invalidPassword: 'La contraseña debe tener entre 8 y 128 caracteres.',
      wrongCredentials: 'El nombre de usuario o la contraseña no son correctos.',
      tooManySignUps: 'Ya se han creado demasiadas cuentas desde tu red hoy. Inténtalo mañana.',
      tooManyAttempts: 'Demasiados intentos. Espera un poco y vuelve a probar.',
      unexpected: 'Algo ha fallado. Inténtalo de nuevo.',
    },
  },
};

export type Translations = typeof es;
