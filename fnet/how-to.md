# @fnet/config Developer Guide

## Overview

The `@fnet/config` library simplifies the process of loading and managing configuration files in your applications. It is particularly useful for environments where configurations need to be dynamic and flexible. The library allows developers to effortlessly locate configuration files across specified directories and optionally transfer configuration-defined environment variables to `process.env`.

## Installation

To use `@fnet/config` in your project, you can install it via npm or yarn with the following commands:

```bash
npm install @fnet/config
```

```bash
yarn add @fnet/config
```

## Usage

The library provides a default asynchronous function designed to locate and process configuration files, handling various extensions such as `.fnet`, `.fnet.yaml`, and `.fnet.yml`. Below is a step-by-step guide on how to use the library.

```javascript
import loadConfig from '@fnet/config';

async function loadMyConfig() {
  try {
    const config = await loadConfig({
      name: 'myConfig',                    // Name of the config file without extension
      dir: ['path/to/config', 'another/path'], // Directories to search
      rel: ['./.fnet/'],                   // Optional: only these paths (default: climb to the root)
      transferEnv: true,                   // Transfer env variables to process.env
      optional: false,                     // Throws error if file not found
      tags: ['production']                 // Filter by specific tags in YAML
    });

    console.log('Configuration file:', config.file);
    console.log('Parsed data:', config.data);
    console.log('Raw content:', config.raw);
  } catch (error) {
    console.error('Error loading configuration:', error);
  }
}

loadMyConfig();
```

## Examples

Below are examples demonstrating typical usage scenarios for `@fnet/config`.

### Example 1: Loading a Single Configuration File

```javascript
import loadConfig from '@fnet/config';

async function loadSingleConfig() {
  const config = await loadConfig({ name: 'app-config' });
  console.log(config.file);  // Absolute path to the found file
  console.log(config.data);  // Parsed configuration data
}
```

### Example 2: Loading Multiple Configuration Files

```javascript
import loadConfig from '@fnet/config';

async function loadMultipleConfigs() {
  const configs = await loadConfig({
    name: ['db-config', 'api-config'],
    dir: process.cwd()
  });
  
  configs.forEach(config => {
    console.log('File:', config.file);
    console.log('Data:', config.data);
  });
}
```

### Example 3: Handling Optional Configurations

```javascript
import loadConfig from '@fnet/config';

async function loadOptionalConfig() {
  try {
    const config = await loadConfig({
      name: 'optional-config',
      optional: true  // Returns null if file not found
    });
    
    if (config) {
      console.log('Configuration loaded:', config.data);
    } else {
      console.log('Configuration file not found');
    }
  } catch (e) {
    console.log('Unexpected error:', e.message);
  }
}
```

## Configuration File Search

The library searches for configuration files in the following order, nearest first:
1. In each specified directory (or `process.cwd()` if not specified) and every folder above it, up to the file system root: `<folder>/.fnet/`
2. Then the home directory's `.fnet/` (`$HOME`, then `%USERPROFILE%`, then `os.homedir()`)
3. In each folder, with the extensions `.yml`, `.yaml`, `.fnet.yml`, `.fnet.yaml`, `.fnet`

A `.fnet/` in a shared folder (others may write and the sticky bit is set, as on `/tmp`) is skipped (since 0.3.2; not on Windows; a 0777 drive without the sticky bit, such as WSL `/mnt/c`, is read). Give such a file as `file` to read it on purpose.

When `rel` is given, the search keeps the behaviour before 0.3.0: each relative path inside each directory and inside the home directory.

## Return Value Structure

The function returns an object (or array of objects) with the following properties:
- `file`: Absolute path to the found configuration file
- `data`: Parsed configuration data
- `config`: Alias for data (deprecated)
- `raw`: Raw YAML content

## Acknowledgement

The `@fnet/config` library uses `@fnet/yaml` for parsing YAML files, ensuring efficient and reliable handling of configuration files.
