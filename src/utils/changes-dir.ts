import * as fs from 'node:fs';
import * as path from 'node:path';

const DEFAULT_CHANGES_DIR = path.join('openspec', 'changes');

/**
 * Resolves the config file path without pulling in yaml/zod or emitting
 * console warnings. Used by startup-sensitive and root-resolution callers.
 */
function findConfigFile(projectRoot: string): string | null {
  const yamlPath = path.join(projectRoot, 'openspec', 'config.yaml');
  if (fs.existsSync(yamlPath)) {
    return yamlPath;
  }
  const ymlPath = path.join(projectRoot, 'openspec', 'config.yml');
  return fs.existsSync(ymlPath) ? ymlPath : null;
}

/**
 * Reads a simple top-level scalar value for `key` from openspec/config.{yaml,yml}
 * without importing yaml/zod or emitting warnings on malformed YAML.
 */
export function readTopLevelScalarSilent(projectRoot: string, key: string): string | undefined {
  const configPath = findConfigFile(projectRoot);
  if (configPath === null) {
    return undefined;
  }

  let content: string;
  try {
    content = fs.readFileSync(configPath, 'utf-8');
  } catch {
    return undefined;
  }

  const linePattern = new RegExp(`^${key}:\\s*(.+?)\\s*$`);
  for (const rawLine of content.split(/\r?\n/u)) {
    if (rawLine.startsWith('#')) {
      continue;
    }
    const match = linePattern.exec(rawLine);
    if (!match) {
      continue;
    }

    const rawValue = match[1];
    if (rawValue.startsWith('"')) {
      const endQuote = rawValue.indexOf('"', 1);
      if (endQuote === -1) {
        return undefined;
      }
      const unquoted = rawValue.slice(1, endQuote);
      return unquoted.length > 0 ? unquoted : undefined;
    }
    if (rawValue.startsWith("'")) {
      const endQuote = rawValue.indexOf("'", 1);
      if (endQuote === -1) {
        return undefined;
      }
      const unquoted = rawValue.slice(1, endQuote);
      return unquoted.length > 0 ? unquoted : undefined;
    }

    const stripped = rawValue.replace(/\s+#.*$/, '').trim();
    if (
      stripped.length === 0 ||
      stripped.startsWith('|') ||
      stripped.startsWith('>') ||
      stripped.startsWith('[') ||
      stripped.startsWith('{')
    ) {
      return undefined;
    }
    return stripped;
  }

  return undefined;
}

export function readChangesDirSilent(projectRoot: string): string | undefined {
  return readTopLevelScalarSilent(projectRoot, 'changesDir');
}

export function readSchemaSilent(projectRoot: string): string | undefined {
  return readTopLevelScalarSilent(projectRoot, 'schema');
}

/**
 * Returns the changes directory path for a project, honoring `changesDir` in
 * `openspec/config.yaml` without importing yaml/zod or emitting warnings.
 */
export function getChangesDir(projectRoot: string): string {
  const configured = readChangesDirSilent(projectRoot);
  if (configured) {
    return path.join(projectRoot, configured);
  }
  return path.join(projectRoot, DEFAULT_CHANGES_DIR);
}
