/**
 * Provider-agnostic agent loop.
 * Client posts { provider, apiKey, model, caseState, userMessage, history }.
 * Server runs up to N tool-call rounds and returns:
 *   { case, assistantText, toolEvents, clarifications, history }
 *
 * History is returned so client can persist/replay the conversation.
 */

import { TOOL_SCHEMAS, SYSTEM_PROMPT, executeTool } from './agentTools.js';
import { ENDO_TOOL_SCHEMAS, ENDO_SYSTEM_PROMPT, executeEndoTool } from './endometrial/agentTools.js';
import { PATHOLOGY_TOOL_SCHEMAS, PATHOLOGY_SYSTEM_PROMPT, executePathologyTool } from './pathology/agentTools.js';
import { PROSTATE_TOOL_SCHEMAS, PROSTATE_SYSTEM_PROMPT, executeProstateTool } from './prostate/agentTools.js';
import { LUNG_TOOL_SCHEMAS, LUNG_SYSTEM_PROMPT, executeLungTool } from './lung/agentTools.js';
import { PLACENTA_TOOL_SCHEMAS, PLACENTA_SYSTEM_PROMPT, executePlacentaTool, TWIN_PLACENTA_TOOL_SCHEMAS, TWIN_PLACENTA_SYSTEM_PROMPT, executeTwinPlacentaTool } from './placenta/agentTools.js';
import { KIDNEY_TOOL_SCHEMAS, KIDNEY_SYSTEM_PROMPT, executeKidneyTool } from './kidney/agentTools.js';
import { COLON_TOOL_SCHEMAS, COLON_SYSTEM_PROMPT, executeColonTool } from './colon/agentTools.js';
import { OVARY_TOOL_SCHEMAS, OVARY_SYSTEM_PROMPT, executeOvaryTool } from './ovary/agentTools.js';
import { PROSTATE_RP_TOOL_SCHEMAS, PROSTATE_RP_SYSTEM_PROMPT, executeProstateRPTool } from './prostate-resection/agentTools.js';
import { APPENDIX_NET_TOOL_SCHEMAS, APPENDIX_NET_SYSTEM_PROMPT, executeAppendixNetTool } from './appendix-net/agentTools.js';
import {
  runAnthropicTurn,
  buildAnthropicToolResultMessage,
} from './providers/anthropic.js';
import {
  runOpenAITurn,
  buildOpenAIToolResultMessages,
} from './providers/openai.js';

const MAX_ROUNDS = 6;

export async function runAgent({ provider, apiKey, model, caseState, userMessage, history = [] }) {
  if (!apiKey) throw new Error('Missing API key');
  if (provider !== 'anthropic' && provider !== 'openai') {
    throw new Error(`Unsupported provider: ${provider}`);
  }

  const organ = caseState?.organ;
  const isAppendixNet = organ === 'appendix-net';
  const isEndo       = organ === 'endometrium';
  const isPathology  = organ === 'pathology';
  const isProstate   = organ === 'prostate';
  const isLung       = organ === 'lung';
  const isPlacenta   = organ === 'placenta';
  const isTwinPlacenta = isPlacenta && caseState?.mode === 'placenta-twin';
  const isKidney     = organ === 'kidney';
  const isColon      = organ === 'colon';
  const isOvary      = organ === 'ovary';
  const isProstateRP = organ === 'prostate-resection';
  const tools     = isAppendixNet  ? APPENDIX_NET_TOOL_SCHEMAS
                  : isProstateRP   ? PROSTATE_RP_TOOL_SCHEMAS
                  : isOvary        ? OVARY_TOOL_SCHEMAS
                  : isColon        ? COLON_TOOL_SCHEMAS
                  : isKidney       ? KIDNEY_TOOL_SCHEMAS
                  : isTwinPlacenta ? TWIN_PLACENTA_TOOL_SCHEMAS
                  : isPlacenta     ? PLACENTA_TOOL_SCHEMAS
                  : isLung         ? LUNG_TOOL_SCHEMAS
                  : isProstate     ? PROSTATE_TOOL_SCHEMAS
                  : isPathology    ? PATHOLOGY_TOOL_SCHEMAS
                  : isEndo         ? ENDO_TOOL_SCHEMAS
                  : TOOL_SCHEMAS;
  const sysPrompt = isAppendixNet  ? APPENDIX_NET_SYSTEM_PROMPT
                  : isProstateRP   ? PROSTATE_RP_SYSTEM_PROMPT
                  : isOvary        ? OVARY_SYSTEM_PROMPT
                  : isColon        ? COLON_SYSTEM_PROMPT
                  : isKidney       ? KIDNEY_SYSTEM_PROMPT
                  : isTwinPlacenta ? TWIN_PLACENTA_SYSTEM_PROMPT
                  : isPlacenta     ? PLACENTA_SYSTEM_PROMPT
                  : isLung         ? LUNG_SYSTEM_PROMPT
                  : isProstate     ? PROSTATE_SYSTEM_PROMPT
                  : isPathology    ? PATHOLOGY_SYSTEM_PROMPT
                  : isEndo         ? ENDO_SYSTEM_PROMPT
                  : SYSTEM_PROMPT;
  const execTool  = isAppendixNet  ? executeAppendixNetTool
                  : isProstateRP   ? executeProstateRPTool
                  : isOvary        ? executeOvaryTool
                  : isColon        ? executeColonTool
                  : isKidney       ? executeKidneyTool
                  : isTwinPlacenta ? executeTwinPlacentaTool
                  : isPlacenta     ? executePlacentaTool
                  : isLung         ? executeLungTool
                  : isProstate     ? executeProstateTool
                  : isPathology    ? executePathologyTool
                  : isEndo         ? executeEndoTool
                  : executeTool;

  let currentCase = caseState;
  const toolEvents = [];
  const clarifications = [];
  let assistantText = '';

  // Thread history: per-provider since content shapes differ.
  let threadMessages = [...history];

  // Inject latest user message (text + compact case snapshot so model has context).
  const userBlock = {
    role: 'user',
    content:
      provider === 'anthropic'
        ? [
            {
              type: 'text',
              text:
                `USER MESSAGE:\n${userMessage || '(no new message)'}\n\n` +
                `CURRENT CASE (JSON):\n${JSON.stringify(currentCase, null, 2)}`,
            },
          ]
        : `USER MESSAGE:\n${userMessage || '(no new message)'}\n\nCURRENT CASE (JSON):\n${JSON.stringify(currentCase, null, 2)}`,
  };
  threadMessages.push(userBlock);

  for (let round = 0; round < MAX_ROUNDS; round++) {
    let turn;
    if (provider === 'anthropic') {
      turn = await runAnthropicTurn({
        apiKey,
        model: model || 'claude-opus-4-7',
        system: sysPrompt,
        messages: threadMessages,
        tools,
      });
    } else {
      turn = await runOpenAITurn({
        apiKey,
        model: model || 'gpt-4o',
        system: sysPrompt,
        messages: threadMessages,
        tools,
      });
    }

    if (turn.text) assistantText = turn.text;

    if (!turn.toolCalls.length) {
      // Model produced final text; commit assistant message and stop.
      if (provider === 'anthropic') {
        threadMessages.push({ role: 'assistant', content: turn.assistantContent });
      } else {
        threadMessages.push(turn.assistantMessage);
      }
      break;
    }

    const results = [];
    for (const tc of turn.toolCalls) {
      let r;
      try {
        r = await Promise.resolve(execTool(tc.name, tc.input || {}, currentCase));
      } catch (toolErr) {
        r = { error: String(toolErr?.message || toolErr) };
      }
      if (r.error) {
        results.push({ error: r.error });
      } else {
        if (r.case) currentCase = r.case;
        if (r.result?.ask) clarifications.push(r.result.ask);
        toolEvents.push({ name: tc.name, input: tc.input, result: r.result });
        results.push(r.result ?? { ok: true });
      }
    }

    // Feed tool results back for the next turn.
    if (provider === 'anthropic') {
      threadMessages.push({ role: 'assistant', content: turn.assistantContent });
      threadMessages.push(buildAnthropicToolResultMessage(turn.toolCalls, results));
    } else {
      const [assistantMsg, ...toolMsgs] = buildOpenAIToolResultMessages(
        turn.assistantMessage,
        turn.toolCalls,
        results
      );
      threadMessages.push(assistantMsg, ...toolMsgs);
    }
  }

  return {
    case: currentCase,
    assistantText,
    toolEvents,
    clarifications,
    history: threadMessages,
  };
}
