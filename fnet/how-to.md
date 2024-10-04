# Developer Guide for @fnet/config

## Overview

The `@fnet/config` library is designed to facilitate configuration management in Node.js applications. It provides functionality to locate, parse, and manage YAML configuration files across multiple directories. The primary feature of the library is its ability to normalize paths and optionally transfer environment variables from configuration files to the process environment. This guide outlines the usage of the library's public API so developers can easily integrate it into their projects.

## Installation

To install the `@fnet/config` library, use npm or yarn. This will automatically handle the required dependencies:

```bash
npm install @fnet/config
```

or

```bash
yarn add @fnet/config
```

## Usage

The core feature of the `@fnet/config` library is its ability to load configuration files. This is facilitated through the default exported function, which you can use to search and process configuration files within designated directories.

Here's a basic usage example:

```javascript
import loadConfig from '@fnet/config';

(async () => {
  try {
    const config = await loadConfig({
      name: 'my-config', // The name of your configuration file without extension
      dir: '/my/custom/dir', // The directory to start searching
      tags: ['production'] // Tags for filtering YAML content
    });

    console.log(config.data); // Access your parsed configuration data

  } catch (error) {
    console.error('Configuration loading failed:', error);
  }
})();
```

### Function Parameters

- **name**: (string|string[]) The name of the configuration file, or an array of names if multiple files need to be processed.
- **dir**: (string|string[], optional) Directories to search for the configuration file. Defaults to the current working directory.
- **rel**: (string[], optional) Relative paths to consider within directories. Defaults to a predefined set of relative paths.
- **transferEnv**: (boolean, optional) If true, environment variables from the configuration's `env` section will be loaded into `process.env`. Defaults to true.
- **optional**: (boolean, optional) If set to true, the absence of a configuration file will not throw an error. Defaults to false.
- **tags**: (string[], optional) A list of tags for filtering YAML configuration content.

## Examples

### Processing Multiple Configurations

If you have multiple configuration files to process simultaneously, use an array of names:

```javascript
import loadConfig from '@fnet/config';

(async () => {
  try {
    const configs = await loadConfig({
      name: ['config1', 'config2'],
      dir: '/configs'
    });

    configs.forEach((config, index) => {
      console.log(`Config ${index + 1}:`, config.data);
    });

  } catch (error) {
    console.error('Configuration loading failed:', error);
  }
})();
```

### Handling Optional Configurations

In some scenarios, a configuration file might not be crucial. Set the `optional` flag to true to handle such cases gracefully:

```javascript
import loadConfig from '@fnet/config';

(async () => {
  const config = await loadConfig({
    name: 'optional-config',
    optional: true
  });

  if (config) {
    console.log('Optional configuration loaded:', config.data);
  } else {
    console.log('Configuration file is not present, but it is optional.');
  }
})();
```

## Acknowledgement

The functionality of `@fnet/config` is built upon the robust parsing capabilities provided by `@fnet/yaml`. We acknowledge the developers of this library for their contributions which make seamless YAML processing possible.