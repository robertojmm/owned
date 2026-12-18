import * as fc from 'fast-check';

import type { EntryList } from '@owned/collection-domain';
import { Uuid } from '@owned/domain-driven-design-domain';

import type { EntryReference, Operation } from '../operations/operation';
import { Hlc } from '../value-objects/hlc.value-object';

const aUuid = fc.uuid({ version: 4 });
const DUNE = '11111111-1111-4111-8111-111111111111';
const FAHRENHEIT = '22222222-2222-4222-8222-222222222222';

export const REFERENCES: EntryReference[] = [
  { bookId: DUNE, isbn: '9788466356961' },
  { isbn: '9788466356961' },
  { bookId: DUNE },
  { bookId: FAHRENHEIT, isbn: '9788497596671' },
];

export const aList = fc.constantFrom<EntryList>('owned', 'wanted');
export const aType = fc.constantFrom<Operation['type']>('add', 'remove');
export const aReference = fc.constantFrom(...REFERENCES);

export const anHlc = fc
  .record({ time: fc.nat(), counter: fc.nat(99_999), deviceId: aUuid })
  .map(({ deviceId, ...rest }) => new Hlc({ ...rest, deviceId: Uuid.fromString(deviceId) }));

const fewMoments = fc
  .record({ time: fc.nat(3), counter: fc.nat(2), deviceId: fc.constantFrom(DUNE, FAHRENHEIT) })
  .map(({ deviceId, ...rest }) =>
    new Hlc({ ...rest, deviceId: Uuid.fromString(deviceId) }).toPrimitives(),
  );

export const anOperation: fc.Arbitrary<Operation> = fc
  .record({
    id: aUuid,
    type: aType,
    list: aList,
    reference: aReference,
    label: fc.option(fc.record({ title: fc.constantFrom('Dune', 'Duna') }), { nil: undefined }),
    hlc: fewMoments,
  })
  .map(({ reference, ...operation }) => ({ ...operation, ...reference }));
