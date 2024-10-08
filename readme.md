# @fnet/config

This project is designed to help users locate and parse configuration files, specifically those related to `.fnet`, within specified directories. It provides a simple and automated way to manage configuration files in different environments, making it easier for users to set or transfer environment variables within applications.

## How It Works

The tool works by searching for configuration files based on a given name in designated directories and relative paths. It supports parsing of both single and multiple configuration names and integrates seamlessly with your environment by transferring any specified environment variables from the configuration file to `process.env`.

## Key Features

- **Batch Processing**: The ability to handle multiple configuration files in one operation if an array of names is provided.
- **Path Normalization**: Ensures compatibility of file paths across different operating systems.
- **Environment Variable Management**: Transfers specified environment variables from the configuration files to process environment seamlessly.
- **Tag Filtering**: Allows processing of configuration content based on specified tags, which helps in filtering relevant information.
- **Optional Configuration**: Users can specify if the presence of a configuration file is optional to prevent interruptions.

## Conclusion

@fnet/config is a practical tool for managing and parsing configuration files within specified search parameters. It offers convenience in environment management with minimal setup, ensuring your application's configuration needs are met efficiently without unnecessary complexity.