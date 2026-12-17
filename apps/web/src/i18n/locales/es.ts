export const es = {
  language: {
    label: 'Idioma',
    es: 'Español',
    en: 'English',
  },
  home: {
    tagline: 'Comprueba si ya tienes un libro antes de volver a comprarlo.',
  },
  common: {
    retry: 'Reintentar',
  },
  books: {
    searchTitle: '¿Qué libro buscas?',
    searchPlaceholder: 'Título, autor o ISBN',
    search: 'Buscar',
    searching: 'Buscando…',
    looking: 'Buscando el libro…',
    noResults: 'No hemos encontrado ningún libro con «{{text}}».',
    tooShort: 'Escribe al menos dos letras.',
    wrongIsbn: 'Ese ISBN no es correcto. Revisa los números.',
    searchAnother: 'Buscar otro libro',
    originalTitle: 'Título original: {{title}}',
    publisher: 'Editorial',
    year: 'Año',
    language: 'Idioma',
    problems: {
      notFound: {
        title: 'No conocemos este ISBN',
        hint: 'Puede que el libro sí aparezca si lo buscas por su título.',
      },
      unavailable: {
        title: 'Ahora no podemos consultarlo',
        hint: 'El catálogo del que sacamos los datos no responde o tiene demasiadas consultas. Prueba en unos segundos.',
      },
      wrongIsbn: {
        title: 'Este ISBN no es correcto',
        hint: 'Comprueba que has escrito bien todos los números.',
      },
      unexpected: {
        title: 'Algo ha fallado',
        hint: 'Comprueba tu conexión e inténtalo de nuevo.',
      },
    },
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
