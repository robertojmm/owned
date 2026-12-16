import { Static, type TSchema, Type } from '@sinclair/typebox';
import { TypeCheck, TypeCompiler } from '@sinclair/typebox/compiler';

import type { UnknownAny } from '@owned/custom-types';

export class Schema<T extends TSchema> {
  private compiled: TypeCheck<T>;

  private constructor(private readonly internalSchema: T) {
    this.compiled = TypeCompiler.Compile(internalSchema);
  }

  static create<T extends TSchema>(createSchema: (builder: typeof Type) => T): Schema<T> {
    return new Schema(createSchema(Type));
  }

  getSchema() {
    return this.internalSchema;
  }

  validate(value: unknown): Static<T> {
    const errors = [...this.compiled.Errors(value)];

    if (errors.length) {
      throw new Error(`Error while validating schema`, { cause: errors });
    }

    return value as Static<typeof this.internalSchema>;
  }
}

export type GetSchema<T extends Schema<UnknownAny>> = T extends Schema<infer S> ? Static<S> : never;
