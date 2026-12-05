// POST /api/conversation/[id]/messages → Server-Sent Events.
// Contrato: layers/conversation/shared/schemas/{message,stream}.ts e docs/contracts/conversa.md.
// SIMULAÇÃO até a MIR-99 trocar a fonte pelo Qwen nesta mesma rota.
import { createMessagesHandler } from '../../../scenarios/handler'

export default createMessagesHandler()
