import { type Clock, Query } from '@owned/domain-driven-design-application';
import { UserId } from '@owned/shared-kernel';

import { AccountNotFoundException } from '../exceptions/account-not-found.exception';
import type { PersonalDataReader } from '../ports/personal-data-reader';
import { type PersonalDataView, toPersonalDataView } from '../views/personal-data-view';

export interface ExportPersonalDataInput {
  userId: string;
}

export class ExportPersonalDataQuery extends Query<ExportPersonalDataInput, PersonalDataView> {
  constructor(
    private readonly reader: PersonalDataReader,
    private readonly clock: Clock,
  ) {
    super();
  }

  async execute(input: ExportPersonalDataInput): Promise<PersonalDataView> {
    const data = await this.reader.read(UserId.fromString(input.userId));

    if (!data) {
      throw new AccountNotFoundException(input.userId);
    }

    return toPersonalDataView(data, this.clock.now());
  }
}
