import type { DomainEvent } from "@/types";

type EventMap = {
  [K in DomainEvent["type"]]: Extract<DomainEvent, { type: K }>;
};

export class EventBus {
  private handlers = new Map<keyof EventMap, Set<(event: EventMap[keyof EventMap]) => void>>();

  on<K extends keyof EventMap>(type: K, handler: (event: EventMap[K]) => void): () => void {
    let set = this.handlers.get(type);
    if (!set) {
      set = new Set();
      this.handlers.set(type, set);
    }
    set.add(handler as (event: EventMap[keyof EventMap]) => void);
    return () => set!.delete(handler as (event: EventMap[keyof EventMap]) => void);
  }

  emit<K extends keyof EventMap>(event: EventMap[K]): void {
    const set = this.handlers.get(event.type);
    if (set) {
      for (const handler of set) {
        handler(event);
      }
    }
  }

  clear(): void {
    this.handlers.clear();
  }
}
