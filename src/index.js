import fs from "node:fs";
import path from "node:path";
import fnetYaml from "@fnet/yaml";

export default async ({
    name,
    dir = [process.cwd()],
    rel = ['./.fnet/', '../.fnet/', '../../.fnet/', '../../../.fnet/'],
    transferEnv = true,
    optional = false,
}) => {
    // Ensure that 'name' is provided.
    if (!name) throw new Error("name is required");

    // If 'name' is an array, validate each element and perform batch processing.
    if (Array.isArray(name)) {
        name.forEach(singleName => {
            if (typeof singleName !== 'string') {
                throw new Error("Each element in the name array should be a string");
            }
        });
        // Use Promise.all to wait for all asynchronous operations to complete
        return await Promise.all(name.map(singleName => processSingleName(singleName, dir, rel, transferEnv, optional)));
    } else if (typeof name === 'string') {
        return await processSingleName(name, dir, rel, transferEnv, optional);
    } else {
        throw new Error("'name' should be either a string or an array of strings");
    }
};

async function processSingleName(name, dir, rel, transferEnv, optional){
    // Prepare 'dirs' based on provided 'dir' or default.
    const dirs = Array.isArray(dir) ? dir : [dir];

    // Add user's directory to 'dirs'.
    dirs.push(process.env.HOME || process.env.USERPROFILE);

    // Prepare 'rels' based on provided 'rel' or default.
    const rels = Array.isArray(rel) ? rel : [rel];

    // Extensions to be checked in order.
    const extensions = ['.fnet', '.fnet.yaml'];

    // Loop through combinations of 'dirs', 'rels', and 'extensions' to find the file.
    for (let i = 0; i < dirs.length; i++) {
        const dir = dirs[i];
        for (let j = 0; j < rels.length; j++) {
            for (let k = 0; k < extensions.length; k++) {
                const filePath = path.resolve(dir, rels[j], `${name}${extensions[k]}`);
                if (fs.existsSync(filePath)) {
                    // If the file exists, read and parse it.
                    const data = fs.readFileSync(filePath, "utf8");
                    const { parsed } = await fnetYaml({ content: data });

                    // If 'transferEnv' is true and there's an 'env' section, transfer values to process.env.
                    if (transferEnv && parsed.env && typeof parsed.env === "object") {
                        for (const key in parsed.env) {
                            process.env[key] = parsed.env[key];
                        }
                    }

                    return {
                        file: filePath,
                        data: parsed,
                    };
                }
            }
        }
    }

    if (!optional)
        throw new Error(`Unable to find '${name}' in any of the following directories: ${dirs.join(", ")}`);
};