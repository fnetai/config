import fs from "node:fs";
import path from "node:path";
import parseYaml from "@fnet/yaml";

/**
 * @typedef {Object} ConfigResult
 * @property {string} file - Absolute path to the found configuration file
 * @property {Object} data - Parsed configuration data
 * @property {Object} config - Alias for data (deprecated)
 * @property {string} raw - Raw YAML content
 */

/**
 * Loads and processes configuration files from specified directories.
 * Searches for files with extensions: .fnet, .fnet.yaml, or .fnet.yml
 * in the given directories and their relative subdirectories.
 * 
 * @param {Object} args - The configuration options
 * @param {string|string[]} args.name - The name of the configuration file(s) without extension
 * @param {string|string[]} [args.dir=process.cwd()] - Directory or array of directories to search in
 * @param {string[]} [args.rel=['./.fnet/', '../.fnet/', '../../.fnet/', '../../../.fnet/']] - Relative paths to check within each directory
 * @param {boolean} [args.transferEnv=true] - If true, copies properties from config's env object to process.env
 * @param {boolean} [args.optional=false] - If true, returns null instead of throwing when file isn't found
 * @param {string[]} [args.tags=[]] - Tags to filter YAML content
 * @returns {Promise<ConfigResult|ConfigResult[]>} Configuration result object or array of results
 * @throws {Error} If file not found and optional=false
 * @example
 * // Load single config
 * const config = await loadConfig({ name: 'app-config' });
 * 
 * // Load multiple configs
 * const configs = await loadConfig({ 
 *   name: ['db-config', 'api-config'],
 *   dir: ['./config', '/etc/myapp']
 * });
 */
export default async ({
  name,
  dir = process.cwd(),
  rel = ['./.fnet/', '../.fnet/', '../../.fnet/', '../../../.fnet/'],
  transferEnv = true,
  optional = false,
  tags = []
} = {}) => {
  name = name || '';
  return Array.isArray(name)
    ? await Promise.all(name.map(singleName => processConfig(singleName, dir, rel, transferEnv, optional, tags)))
    : await processConfig(name, dir, rel, transferEnv, optional, tags);
};

async function processConfig(name, dir, rel, transferEnv, optional, tags) {
  const dirs = [].concat(dir, process.env.HOME || process.env.USERPROFILE).map(d => path.normalize(d));
  const rels = [].concat(rel).map(r => path.normalize(r));
  const extensions = ['.fnet', '.fnet.yaml', '.fnet.yml'];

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
