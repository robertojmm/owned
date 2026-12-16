import { once } from 'node:events';
import { type AddressInfo, createServer, type Socket } from 'node:net';

const bulk = (value: string) => `$${Buffer.byteLength(value)}\r\n${value}\r\n`;

/** A server that speaks just enough of the Redis protocol, so that tests need no actual Redis. */
export async function startFakeRedis() {
  const values = new Map<string, string>();
  const lists = new Map<string, string[]>();
  const commands: string[][] = [];
  const sockets = new Set<Socket>();

  function reply([name, key, value, stop]: string[]): string {
    switch (name.toUpperCase()) {
      case 'GET':
        return values.has(key) ? bulk(values.get(key) as string) : '$-1\r\n';
      case 'SET':
        values.set(key, value);
        return '+OK\r\n';
      case 'DEL':
        return `:${values.delete(key) || lists.delete(key) ? 1 : 0}\r\n`;
      case 'RPUSH': {
        const list = lists.get(key) ?? [];
        list.push(value);
        lists.set(key, list);
        return `:${list.length}\r\n`;
      }
      case 'RPOP': {
        const popped = lists.get(key)?.pop();
        return popped === undefined ? '$-1\r\n' : bulk(popped);
      }
      case 'LRANGE': {
        const list = lists.get(key) ?? [];
        const at = (index: number) => (index < 0 ? list.length + index : index);
        const range = list.slice(Math.max(0, at(Number(value))), at(Number(stop)) + 1);
        return `*${range.length}\r\n${range.map(bulk).join('')}`;
      }
      case 'INCR': {
        const count = Number(values.get(key) ?? 0) + 1;
        values.set(key, String(count));
        return `:${count}\r\n`;
      }
      case 'EXPIRE':
        return `:${values.has(key) || lists.has(key) ? 1 : 0}\r\n`;
      case 'HELLO':
        return `%1\r\n${bulk('proto')}:3\r\n`;
      default:
        return '+OK\r\n';
    }
  }

  const server = createServer(socket => {
    let pending = '';
    // Commands sent after a MULTI wait for the EXEC.
    let transaction: string[][] | undefined;
    sockets.add(socket);
    socket.on('error', () => {});
    socket.on('close', () => sockets.delete(socket));
    socket.on('data', data => {
      pending += data;

      for (let parsed = parse(pending); parsed; parsed = parse(pending)) {
        pending = pending.slice(parsed.length);
        commands.push(parsed.command);
        const name = parsed.command[0].toUpperCase();

        if (name === 'MULTI') {
          transaction = [];
          socket.write('+OK\r\n');
        } else if (name === 'EXEC') {
          const queued = transaction ?? [];
          transaction = undefined;
          socket.write(`*${queued.length}\r\n${queued.map(reply).join('')}`);
        } else if (transaction) {
          transaction.push(parsed.command);
          socket.write('+QUEUED\r\n');
        } else {
          socket.write(reply(parsed.command));
        }
      }
    });
  });

  server.listen(0, '127.0.0.1');
  await once(server, 'listening');

  return {
    url: `redis://127.0.0.1:${(server.address() as AddressInfo).port}`,
    commands,
    dropConnections() {
      for (const socket of sockets) {
        socket.destroy();
      }
    },
    stop() {
      this.dropConnections();
      server.close();
    },
  };
}

/** Reads a command of ASCII strings, such as `*2\r\n$3\r\nGET\r\n$1\r\na\r\n`, if it is complete. */
function parse(text: string): { command: string[]; length: number } | undefined {
  const lines = text.split('\r\n');
  const lineCount = 1 + 2 * Number(lines[0].slice(1));

  if (!text.startsWith('*') || lines.length <= lineCount) {
    return undefined;
  }

  return {
    command: lines.slice(1, lineCount).filter((_, index) => index % 2 === 1),
    length: `${lines.slice(0, lineCount).join('\r\n')}\r\n`.length,
  };
}
