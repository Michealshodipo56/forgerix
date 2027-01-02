import { z } from "zod";

import { AGENT_EXECUTION_ORDER, isAgentType } from "./types";

const agentId = z.string().refine(isAgentType, "Unknown agent ID");

export const generateSchema = z.object({
  aiProvider: z.string().trim().min(1).optional().default("evomap"),
  aiModel: z.string().trim().min(1).optional(),
  generationOptions: z.record(z.string(), z.any()).optional(),
  // Only omission requests all agents. Empty or invalid subsets are errors.
  enabledAgents: z.array(agentId).min(1).max(AGENT_EXECUTION_ORDER.length).optional(),
  agentModels: z.record(agentId, z.string().trim().min(1).max(256)).optional(),
  apiKey: z.string().min(1).optional(),
});
