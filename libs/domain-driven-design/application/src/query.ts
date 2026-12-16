/** Reads the state of the application, never changing it. Not a use case: it does nothing to the domain. */
export abstract class Query<Input = void, Output = void> {
  abstract execute(input: Input): Promise<Output>;
}
