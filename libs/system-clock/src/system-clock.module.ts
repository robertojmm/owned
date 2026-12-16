import { Module } from '@nestjs/common';

import { Clock } from '@owned/domain-driven-design-application';

import { SystemClock } from './system-clock';

@Module({
  providers: [{ provide: Clock, useClass: SystemClock }],
  exports: [Clock],
})
export class SystemClockModule {}
