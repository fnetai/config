import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import parseYaml from "@fnet/yaml";

/**
 * @typedef {Object} Input
 * @property {string|string[]} name - The name of the configuration file(s) without extension
 * @property {string} [file] - Direct file path (ignores name, dir, rel, and extension search)
 * @property {string|string[]} [dir=process.cwd()] - Directory or array of directories to search in
 * @property {string[]} [rel] - Relative paths to check within each directory and the home directory.
 *   When not given, each directory and every folder above it, up to the file system root, is
 *   checked for `.fnet/`, then the home directory's `.fnet/`.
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
  rel,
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

// The home directory: $HOME, then %USERPROFILE%, then what the operating system says.
function homeDir() {
  return process.env.HOME || process.env.USERPROFILE || os.homedir();
}

// Whether a folder is shared: others may write into it and it has the sticky bit, as /tmp and
// /var/tmp have. Never on Windows. A drive that shows every folder as 0777 (WSL /mnt/c, FAT) has
// no sticky bit, so a .fnet/ there is read.
function shared(folder) {
  if (process.platform === 'win32') return false;
  try {
    return (fs.statSync(folder).mode & 0o1002) === 0o1002;
  } catch {
    return false;
  }
}

// A .fnet/ in a shared folder (/tmp/.fnet/) could have been put there by someone else: it is not
// read. Only when climbing (no rel).
function trusted(place) {
  return !shared(path.dirname(place));
}

// The .fnet/ folders to look in, nearest first, each once.
// Without rel: each directory and every folder above it up to the root, then ~/.fnet/.
// With rel (as before 0.3.0): each rel inside each directory and inside the home directory.
function placesOf(dir, rel) {
  const home = homeDir();
  const dirs = [].concat(dir, home || []).map(d => path.resolve(path.normalize(d)));
  const places = [];

  if (rel === undefined || rel === null) {
    for (const start of [].concat(dir).map(d => path.resolve(path.normalize(d)))) {
      let current = start;
      while (true) {
        places.push(path.join(current, '.fnet'));
        const parent = path.dirname(current);
        if (parent === current) break;
        current = parent;
      }
    }
    if (home) places.push(path.join(path.resolve(home), '.fnet'));
    return [...new Set(places)];
  } else {
    const rels = [].concat(rel).map(r => path.normalize(r));
    for (const currentDir of dirs) {
      for (const currentRel of rels) places.push(path.resolve(currentDir, currentRel));
    }
  }

  return [...new Set(places)];
}

async function processConfig(name, dir, rel, transferEnv, optional, tags) {
  const all = placesOf(dir, rel);
  const climbing = rel === undefined || rel === null;
  const places = climbing ? all.filter(trusted) : all;
  const skipped = climbing ? all.filter(place => !trusted(place) && fs.existsSync(place)) : [];
  const extensions = ['.yml','.yaml','.fnet.yml', '.fnet.yaml', '.fnet'];

  for (const place of places) {
    for (const extension of extensions) {
      const filePath = path.join(place, `${name}${extension}`);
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

  if (!optional) {
    const notRead = skipped.length ? `; not read, in a folder others may write into: ${skipped.join(", ")}` : '';
    throw new Error(`Unable to find '${name}' in any of the following directories: ${places.join(", ")}${notRead}`);
  }
};
