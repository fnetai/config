# lib-load-fnet-config JavaScript Library

This JavaScript library, **lib-load-fnet-config**, is primarily used for locating and loading configuration data. The intended users are developers or system administrators to facilitate a more streamlined method of configuration file handling in their applications.

## Main Purpose
The main function of this library takes an object as an argument, which can include several properties used to specify how to find and load the configuration file. The script checks for either a '.fnet' or '.fnet.yaml' file in a set of specified directories and relative paths, or alternatively defaults to the user's home directory or process's working directory if no specific paths are input. 

The library's significant feature is its ability to process multiple configuration files in a batch if provided with an array of names, expediting the configuration process for more extensive software systems.

- The **`name`** property is used to specify the name or names of the configuration file(s). It's mandatory to ensure the correct file is located and processed.
- The **`dir`** and **`rel`** properties are used to specify directories and relative paths from which to locate the file(s). 
- The **`transferEnv`** property transfers values to process.env if an 'env' section exists within the configuration file.
- The **`optional`** property determines if an error is thrown when a file can't be located.

## Significance
The key point of significance for users of lib-load-fnet-config is the **autonomy and flexibility it provides**. This feature is particularly helpful:

1. For *dynamic software systems* with numerous changing environment variables to consider.
2. For *systems with various configuration files* spread across different directories.

This functionality allows better organization and manageability of configuration files for software systems, automating an otherwise manual process and thereby significantly reducing the potential for error and inefficiency.

### Error Handling
This library provides comprehensive error handling, enhancing its user-friendly aspect by checking argument types and throwing relevant errors to alert the user when incorrect input is provided. This feature considerably reduces debugging time. It contributes to the transparent, predictable functioning of the library, improving the **development experience** and the **performance and reliability** of the larger software system.