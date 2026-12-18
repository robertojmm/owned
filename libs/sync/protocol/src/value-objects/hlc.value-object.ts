import { invariant, Uuid, ValueObject } from '@owned/domain-driven-design-domain';

const TIME_LENGTH = 15;
const COUNTER_LENGTH = 5;
const FORMAT = /^(\d{15})-(\d{5})-(.+)$/;

export const MAX_COUNTER = 10 ** COUNTER_LENGTH - 1;

interface HlcProps {
  time: number;
  counter: number;
  deviceId: Uuid;
}

export class Hlc extends ValueObject<HlcProps> {
  constructor(props: HlcProps) {
    super(props);

    const { time, counter } = props;

    invariant(
      `Invalid time of an HLC: ${time}`,
      Number.isInteger(time) && time >= 0 && time < 10 ** TIME_LENGTH,
    );
    invariant(
      `Invalid counter of an HLC: ${counter}`,
      Number.isInteger(counter) && counter >= 0 && counter <= MAX_COUNTER,
    );
  }

  static fromString(text: string): Hlc {
    const [, time, counter, deviceId] = FORMAT.exec(text) ?? [];

    invariant(`Invalid HLC: '${text}'`, time && counter && deviceId);

    return new Hlc({
      time: Number(time),
      counter: Number(counter),
      deviceId: Uuid.fromString(deviceId),
    });
  }

  get time(): number {
    return this.props.time;
  }

  get counter(): number {
    return this.props.counter;
  }

  isAfter(other: Hlc): boolean {
    return this.toPrimitives() > other.toPrimitives();
  }

  isAheadOf(now: number, toleranceInMs: number): boolean {
    return this.time > now + toleranceInMs;
  }

  toPrimitives(): string {
    const { time, counter, deviceId } = this.props;

    return [
      String(time).padStart(TIME_LENGTH, '0'),
      String(counter).padStart(COUNTER_LENGTH, '0'),
      deviceId.toPrimitives(),
    ].join('-');
  }
}
