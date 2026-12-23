export abstract class PushRequests {
  abstract request(notificationId: string): Promise<void>;
}
