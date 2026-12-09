import {Client, Storage, ID} from "node-appwrite";
import {InputFile} from "node-appwrite/file";
import config from "../config/env.js";

const {endpoint, projectId, bucketId, apiKey} = config.appwrite;

const storage = new Storage(new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey));

// Appwrite Storage behind three calls, so the rest of the app never sees the SDK.
export async function upload(buffer, name) {
  const file = await storage.createFile({
    bucketId,
    fileId: ID.unique(),
    file: InputFile.fromBuffer(buffer, name),
  });
  return file.$id;
}

export async function remove(fileId) {
  await storage.deleteFile({bucketId, fileId});
}

// The bucket grants read("any"), so this URL opens without a key.
export function viewUrl(fileId) {
  return `${endpoint}/storage/buckets/${bucketId}/files/${fileId}/view?project=${projectId}`;
}
