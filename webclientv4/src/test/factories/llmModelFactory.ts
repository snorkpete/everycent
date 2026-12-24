import type { LlmModelData } from '../../app/llm-models/llmModel.types';

export function buildLlmModel(overrides?: Partial<LlmModelData>): LlmModelData {
  return {
    id: 1,
    provider: 'ollama',
    name: 'test-model',
    url: 'http://localhost:11434',
    ...overrides,
  };
}
