export type ActionState = { ok: boolean; message: string; ts?: number };
export const initialActionState: ActionState = { ok: false, message: "" };

export const fail = (message: string): ActionState => ({ ok: false, message, ts: Date.now() });
export const success = (message: string): ActionState => ({ ok: true, message, ts: Date.now() });
