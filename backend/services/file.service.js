import fs from "fs";
import path from "path";
import FormData from "form-data";
import axios from "axios";
import config from "../src/config/env.js";
import HttpError from "../src/common/http-error.js";

const {
  endpoint: APPWRITE_ENDPOINT,
  projectId: APPWRITE_PROJECT_ID,
  bucketId: APPWRITE_BUCKET_ID,
  apiKey: APPWRITE_API_KEY,
} = config.appwrite;

class FileService {
  async save(file) {
    if (!file || !file.buffer) {
      throw HttpError.BadRequestError(
        "Fayl tanlanmadi yoki noto'g'ri formatda"
      );
    }

    const filename = `${Date.now()}_${file.originalname}`;
    const uploadsDir = path.join(process.cwd(), "uploads");

    if (!fs.existsSync(uploadsDir)) {
      await fs.promises.mkdir(uploadsDir, {recursive: true});
    }

    const filePath = path.join(uploadsDir, filename);
    await fs.promises.writeFile(filePath, file.buffer);

    const form = new FormData();
    form.append("fileId", "unique()"); // Appwrite generates the ID
    form.append("file", fs.createReadStream(filePath));

    const {data} = await axios.post(
      `${APPWRITE_ENDPOINT}/storage/buckets/${APPWRITE_BUCKET_ID}/files`,
      form,
      {
        headers: {
          ...form.getHeaders(),
          "X-Appwrite-Project": APPWRITE_PROJECT_ID,
          "X-Appwrite-Key": APPWRITE_API_KEY,
        },
      }
    );

    if (!data.$id) {
      throw HttpError.BadRequestError(
        `Fayl yuklash muvaffaqiyatsiz: ${data.message}`
      );
    }

    await fs.promises.unlink(filePath);

    return {
      fileId: data.$id,
      fileUrl: `${APPWRITE_ENDPOINT}/storage/buckets/${APPWRITE_BUCKET_ID}/files/${data.$id}/view?project=${APPWRITE_PROJECT_ID}`,
    };
  }

  async delete(fileId) {
    try {
      const {data} = await axios.delete(
        `${APPWRITE_ENDPOINT}/storage/buckets/${APPWRITE_BUCKET_ID}/files/${fileId}`,
        {
          headers: {
            "X-Appwrite-Project": APPWRITE_PROJECT_ID,
            "X-Appwrite-Key": APPWRITE_API_KEY,
          },
        }
      );

      return data;
    } catch (error) {
      throw HttpError.BadRequestError(
        "Faylni o'chirishda xatolik: " + error.message
      );
    }
  }
}

export default new FileService();
