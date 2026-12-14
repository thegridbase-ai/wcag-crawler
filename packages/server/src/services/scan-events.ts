/**
 * Where scan progress events go. The server passes its Socket.IO server; the
 * CLI passes a sink that prints progress to the terminal.
 */
export interface ScanEventSink {
  to(room: string): { emit(event: string, payload: Record<string, unknown>): unknown };
}
