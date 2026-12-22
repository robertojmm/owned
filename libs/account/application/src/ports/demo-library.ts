export abstract class DemoLibrary {
  abstract fill(userId: string, today: Date): Promise<void>;
}
