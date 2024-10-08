# @fnet/config Developer Guide

## Overview

The `@fnet/config` library is designed to simplify the process of locating and parsing configuration files in various directory structures. It is particularly useful for applications that require a flexible configuration management system. The library primarily deals with YAML configuration files, enabling developers to easily integrate and manage application settings across different environments. Key functionalities include searching for configuration files across specified directories, supporting environment variable transfers, and filtering content based on tags.

## Installation

To install `@fnet/config`, you can use either npm or yarn:

```bash
# Using npm
npm install @fnet/config

# Using yarn
yarn add @fnet/config
```

## Usage

`@fnet/config` is versatile and can handle both single and batch processing of configuration files. Here is a step-by-step guide on how to use its primary exported function.

### Example: Load a Single Configuration

```javascript
import loadConfig from '@fnet/config';

(async () => {
  try {
    const config = await loadConfig({
      name: 'appConfig'
    });
    console.log(config.data);
  } catch (error) {
    console.error('Error loading configuration:', error);
  }
})();
```

### Example: Load Multiple Configurations

```javascript
import loadConfig from '@fnet/config';

(async () => {
  try {
    const configs = await loadConfig({
      name: ['appConfig', 'dbConfig']
    });
    configs.forEach(config => console.log(config.data));
  } catch (error) {
    console.error('Error loading configurations:', error);
  }
})();
```

## Examples

### Loading with Environment Variable Transfer

By default, the library transfers any `env` content from the configuration into `process.env`. This feature can be disabled if necessary.

```javascript
import loadConfig from '@fnet/config';

(async () => {
  try {
    const config = await loadConfig({
      name: 'envConfig',
      transferEnv: true
    });
    console.log(process.env);
  } catch (error) {
    console.error('Error loading env configuration:', error);
  }
})();
```

### Optional Configuration Files

You can specify configurations as optional. If an optional file is not found, no error will be thrown, which is useful for configurations that vary per environment.

```javascript
import loadConfig from '@fnet/config';

(async () => {
  try {
    const config = await loadConfig({
      name: 'optionalConfig',
      optional: true
    });
    if (config) {
      console.log(config.data);
    } else {
      console.log('Optional configuration not found.');
    }
  } catch (error) {
    console.error('Error loading configuration:', error);
  }
})();
```

### Using Tags for YAML Content Filtering

The library supports filtering YAML content by tags, allowing you to process only specific sections of your configuration.

```javascript
import loadConfig from '@fnet/config';

(async () => {
  try {
    const config = await loadConfig({
      name: 'taggedConfig',
      tags: ['development']
    });
    console.log(config.data);
  } catch (error) {
    console.error('Error loading tagged configuration:', error);
  }
})();
```

## Acknowledgement

The library leverages the `@fnet/yaml` library to handle YAML file parsing, providing reliable and efficient data processing.