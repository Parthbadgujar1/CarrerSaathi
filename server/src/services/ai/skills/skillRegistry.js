/**
 * ECC-inspired Skills Registry.
 *
 * Each AI capability is a versioned, reusable skill with a declared input
 * schema, output schema, and owning agent. Skills are the canonical workflow
 * surface; agents invoke them.
 */

const skills = new Map();

export function registerSkill({ name, version, description, inputSchema, outputSchema, agent, handler }) {
  const key = `${name}@${version}`;
  skills.set(key, {
    key,
    name,
    version,
    description,
    inputSchema,
    outputSchema,
    agent,
    handler,
    registeredAt: new Date().toISOString(),
  });
  return key;
}

export function getSkill(name, version = '1.0.0') {
  return skills.get(`${name}@${version}`);
}

export function listSkills() {
  return [...skills.values()].map((s) => ({
    key: s.key,
    name: s.name,
    version: s.version,
    description: s.description,
    agent: s.agent,
  }));
}

export default { registerSkill, getSkill, listSkills };
