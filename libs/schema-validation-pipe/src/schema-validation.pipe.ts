import { BadRequestException, type PipeTransform } from '@nestjs/common';
import type { Static, TSchema } from '@sinclair/typebox';

import type { Schema } from '@owned/schema';

export class SchemaValidationPipe<T extends TSchema> implements PipeTransform<unknown, Static<T>> {
  constructor(private readonly schema: Schema<T>) {}

  transform(value: unknown): Static<T> {
    try {
      return this.schema.validate(value ?? {});
    } catch (error) {
      throw new BadRequestException(describe(error), { cause: error });
    }
  }
}

function describe(error: unknown): string[] {
  const causes = error instanceof Error && Array.isArray(error.cause) ? error.cause : [];

  return causes.map(({ path, message }) => `${path || '/'}: ${message}`);
}
