export abstract class EditionDetailsRequests {
  abstract request(isbns: readonly string[]): Promise<void>;
}
