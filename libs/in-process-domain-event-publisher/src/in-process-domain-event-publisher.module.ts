import { Module } from '@nestjs/common';

import { DomainEventPublisher } from '@owned/domain-driven-design-application';

import { InProcessDomainEventPublisher } from './in-process-domain-event-publisher';

@Module({
  providers: [
    InProcessDomainEventPublisher,
    { provide: DomainEventPublisher, useExisting: InProcessDomainEventPublisher },
  ],
  exports: [InProcessDomainEventPublisher, DomainEventPublisher],
})
export class InProcessDomainEventPublisherModule {}
