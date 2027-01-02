import type { AdminEventRepository, AdminTargetType } from "./admin-event.repository.js";

export interface AdminActionInput {
  actorId: string;
  action: string;
  targetType: AdminTargetType;
  targetId: string;
}

/** Registra cada cambio del panel. La fecha la pone el servidor, nunca el cliente. */
export class AdminAuditService {
  constructor(
    private readonly events: AdminEventRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async record(input: AdminActionInput): Promise<void> {
    await this.events.append({ ...input, at: this.now() });
  }
}
