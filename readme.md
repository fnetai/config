# @fnet/config

## Introduction

The `@fnet/config` project is a utility designed to simplify the management of configuration files for applications. It helps users locate and parse configuration files written in YAML format, offering flexibility in sourcing these files from multiple directories and paths. This utility is useful when you need to manage configurations consistently across different environments and systems.

## How It Works

`@fnet/config` works by searching for configuration files based on a specified name and within particular directories. It supports handling multiple configuration files at once. The project considers various relative paths and compatible file extensions to locate these configuration files. Once found, it parses the files, extracting and optionally transferring environment variables defined within them to the current process.

## Key Features

- **Batch Processing**: Ability to handle multiple configuration file names in one go.
- **Search Flexibility**: Searches across multiple specified directories and relative paths.
- **YAML Parsing**: Parses YAML files to extract configuration data efficiently.
- **Environment Variable Transfer**: Optionally transfers environment data from configurations to the current process environment.
- **Tag Filtering**: Supports filtering YAML content based on user-defined tags.
- **Optional File Handling**: Capability to specify the optional presence of configuration files.

## Conclusion

`@fnet/config` is a straightforward utility for managing configuration files, focusing on ease of use and flexibility in where and how configurations are sourced. This can be particularly useful for developers and system administrators who need to manage complex configurations across diverse environments.