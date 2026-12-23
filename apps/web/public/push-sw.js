self.addEventListener('push', event => {
  const message = event.data ? event.data.json() : {};

  event.waitUntil(
    self.registration.showNotification(message.title || 'Owned?', {
      body: message.body,
      tag: message.tag,
      icon: '/icons/app-icon-192.png',
      data: { url: message.url || '/' },
    }),
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '/', self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(windows => {
      const open = windows.find(client => client.url.startsWith(self.location.origin));

      if (open) {
        return open.focus().then(client => client.navigate(url));
      }

      return self.clients.openWindow(url);
    }),
  );
});
