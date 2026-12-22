import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { createEditionInformation } from '@owned/catalog-domain';
import { Clock } from '@owned/domain-driven-design-application';
import { Isbn } from '@owned/shared-kernel';

import { MetadataProviderUnavailableException } from '../exceptions/metadata-provider-unavailable.exception';
import {
  FakeMetadataProvider,
  FakeUnitOfWork,
  InMemoryCatalogInformationRepository,
} from '../test-support/fakes';
import {
  LookUpEditionDetailsUseCase,
  PAUSE_BETWEEN_EDITIONS_IN_MS,
} from './look-up-edition-details.use-case';

const KNOWN = '9788497593809';
const FIRST = '9788445000663';
const SECOND = '9788433920157';

class FakeClock extends Clock {
  now(): Date {
    return new Date(Date.UTC(2026, 11, 22));
  }
}

let information: InMemoryCatalogInformationRepository;
let provider: FakeMetadataProvider;
let pauses: number[];
let useCase: LookUpEditionDetailsUseCase;

beforeEach(async () => {
  const uow = new FakeUnitOfWork();
  information = new InMemoryCatalogInformationRepository();
  provider = new FakeMetadataProvider(uow);
  pauses = [];
  useCase = new LookUpEditionDetailsUseCase(
    information,
    provider,
    uow,
    new FakeClock(),
    async time => pauses.push(time),
  );
  provider.editionInformation = { pageCount: 412 };
  await information.saveEdition(
    Isbn.fromString(KNOWN),
    createEditionInformation({ pageCount: 99 }),
    new Date(0),
  );
});

test('asks only for the editions it knows nothing of, pausing between them', async () => {
  await useCase.execute({ isbns: [KNOWN, FIRST, SECOND, FIRST] });

  assert.deepEqual(provider.informationRequests, [FIRST, SECOND]);
  assert.deepEqual(pauses, [PAUSE_BETWEEN_EDITIONS_IN_MS]);
  assert.equal(information.editions.get(SECOND)?.information.pageCount, 412);
  assert.equal(information.editions.get(KNOWN)?.information.pageCount, 99);
});

test('remembers the editions that came without details, not to ask again', async () => {
  provider.editionInformation = undefined;

  await useCase.execute({ isbns: [FIRST] });
  await useCase.execute({ isbns: [FIRST] });

  assert.deepEqual(provider.informationRequests, [FIRST]);
  assert.equal(information.editions.get(FIRST)?.information.pageCount, undefined);
});

test('lets the job try again when the provider is down, keeping what it got', async () => {
  provider.error = new MetadataProviderUnavailableException('open-library', new Error('down'));

  await assert.rejects(useCase.execute({ isbns: [FIRST] }), MetadataProviderUnavailableException);
  assert.equal(information.editions.has(FIRST), false);
});
