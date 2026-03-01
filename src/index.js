import fs from "node:fs";
import path from "node:path";
import parseYaml from "@fnet/yaml";

/**
 * @typedef {Object} Input
 * @property {string|string[]} name - The name of the configuration file(s) without extension
 * @property {string} [file] - Direct file path (ignores name, dir, rel, and extension search)
 * @property {string|string[]} [dir=process.cwd()] - Directory or array of directories to search in
 * @property {string[]} [rel=['./.fnet/', '../.fnet/', '../../.fnet/', '../../../.fnet/']] - Relative paths to check within each directory
 * @property {boolean} [transferEnv=true] - If true, copies properties from config's env object to process.env
 * @property {boolean} [optional=false] - If true, returns null instead of throwing when file isn't found
 * @property {string[]} [tags=[]] - Tags to filter YAML content
 */

/**
 * @typedef {Object} Output
 * @property {string} file - Absolute path to the found configuration file
 * @property {Object} data - Parsed configuration data
 * @property {Object} config - Alias for data (deprecated)
 * @property {string} raw - Raw YAML content
 */

/**
 * Loads and processes configuration files
 * @param {Input} args - Configuration options
 * @returns {Promise<Output|Output[]>} Configuration result object or array of results
 * @throws {Error} If file not found and optional=false
 */
export default async ({
  name,
  file,
  dir = process.cwd(),
  rel = ['./.fnet/', '../.fnet/', '../../.fnet/', '../../../.fnet/'],
  transferEnv = true,
  optional = false,
  tags = []
} = {}) => {
  // If file parameter is provided, use it directly
  if (file) {
    return await processDirectFile(file, transferEnv, optional, tags);
  }

  name = name || '';
  return Array.isArray(name)
    ? await Promise.all(name.map(singleName => processConfig(singleName, dir, rel, transferEnv, optional, tags)))
    : await processConfig(name, dir, rel, transferEnv, optional, tags);
};

async function processDirectFile(filePath, transferEnv, optional, tags) {
  const resolvedPath = path.resolve(filePath);

  if (!fs.existsSync(resolvedPath)) {
    if (!optional) {
      throw new Error(`Configuration file not found: ${resolvedPath}`);
    }
    return null;
  }

  const { raw, parsed } = await parseYaml({ file: resolvedPath, tags });
  if (transferEnv && parsed.env && typeof parsed.env === "object") {
    Object.assign(process.env, parsed.env);
  }

  // TODO: remove duplicate!!!
  return {
    file: resolvedPath,
    data: parsed,
    config: parsed,
    raw: raw
  };
}

async function processConfig(name, dir, rel, transferEnv, optional, tags) {
  const dirs = [].concat(dir, process.env.HOME || process.env.USERPROFILE).map(d => path.normalize(d));
  const rels = [].concat(rel).map(r => path.normalize(r));
  const extensions = ['.fnet', '.fnet.yaml', '.fnet.yml', '.yaml', '.yml'];

  for (const currentDir of dirs) {
    for (const currentRel of rels) {
      for (const extension of extensions) {
        const filePath = path.resolve(currentDir, currentRel, `${name}${extension}`);
        if (fs.existsSync(filePath)) {
          const { raw, parsed } = await parseYaml({ file: filePath, tags });
          if (transferEnv && parsed.env && typeof parsed.env === "object") {
            Object.assign(process.env, parsed.env);
          }

          // TODO: remove duplicate!!!
          return {
            file: filePath,
            data: parsed,
            config: parsed,
            raw: raw
          };
        }
      }
    }
  }

  if (!optional) {
    throw new Error(`Unable to find '${name}' in any of the following directories: ${dirs.join(", ")}`);
  }
};
