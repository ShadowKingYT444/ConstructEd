import type { IncomingMessage, ServerResponse } from 'node:http'
export function tutorHandler(req: IncomingMessage, res: ServerResponse): Promise<void>
export default tutorHandler
