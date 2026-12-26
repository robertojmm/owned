import {
  type CreatedAccount,
  type NewAccount,
  SignUps,
  TooManySignUpsException,
  UsernameTakenException,
} from '@owned/account-application';
import { InvalidPasswordException, InvalidUsernameException } from '@owned/account-domain';
import { type Auth, codeOfAuthError } from '@owned/auth';
import { UserId } from '@owned/shared-kernel';

const EXCEPTIONS_BY_CODE: Record<string, () => Error> = {
  USERNAME_IS_ALREADY_TAKEN: () => new UsernameTakenException(),
  INVALID_USERNAME: () => new InvalidUsernameException(),
  USERNAME_TOO_SHORT: () => new InvalidUsernameException(),
  USERNAME_TOO_LONG: () => new InvalidUsernameException(),
  PASSWORD_TOO_SHORT: () => new InvalidPasswordException(),
  PASSWORD_TOO_LONG: () => new InvalidPasswordException(),
  TOO_MANY_SIGN_UPS: () => new TooManySignUpsException(),
};

export class BetterAuthSignUps extends SignUps {
  constructor(private readonly auth: Auth) {
    super();
  }

  async create({ username, password, client }: NewAccount): Promise<CreatedAccount> {
    const headers = new Headers();

    for (const [name, value] of Object.entries(client)) {
      if (value !== undefined) {
        headers.set(name, value);
      }
    }

    try {
      const { headers: answered, response } = await this.auth.api.signUpEmail({
        body: { username, name: username, password: password.value, email: '' },
        headers,
        returnHeaders: true,
      });

      return {
        userId: UserId.fromString(response.user.id),
        cookies: answered.getSetCookie(),
      };
    } catch (error) {
      const exception = EXCEPTIONS_BY_CODE[codeOfAuthError(error) ?? ''];

      throw exception ? exception() : error;
    }
  }
}
