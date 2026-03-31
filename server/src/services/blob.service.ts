import { put, del } from '@vercel/blob';

const BLOB_TOKEN = process.env.BLOB_READ_WRITE_TOKEN;

if (!BLOB_TOKEN) {
  console.warn('BLOB_READ_WRITE_TOKEN is not set. File uploads to Vercel Blob will fail.');
}

/**
 * Upload a file buffer to Vercel Blob storage.
 * @param buffer File content as Buffer
 * @param filename Desired filename (including extension)
 * @param contentType MIME type
 * @returns Object containing pathname (for deletion) and url (public URL)
 */
export async function uploadToBlob(buffer: Buffer, filename: string, contentType: string): Promise<{ path: string; url: string }> {
  if (!BLOB_TOKEN) {
    throw new Error('BLOB_READ_WRITE_TOKEN is not set');
  }

  const result = await put(filename, buffer, {
    access: 'public',
    addRandomSuffix: true,
    token: BLOB_TOKEN,
    contentType: contentType,
  });

  return { path: result.pathname, url: result.url };
}

/**
 * Delete a file from Vercel Blob storage given its URL.
 * Extracts the pathname from the URL and deletes the blob.
 * @param fileUrl The full blob URL (as stored in attachment.file_path)
 */
export async function deleteFromBlobByUrl(fileUrl: string): Promise<void> {
  if (!BLOB_TOKEN) {
    throw new Error('BLOB_READ_WRITE_TOKEN is not set');
  }

  try {
    const url = new URL(fileUrl);
    // The pathname includes a leading slash; the delete function expects the pathname without leading slash
    const pathname = url.pathname.replace(/^\//, '');
    await del(pathname, { token: BLOB_TOKEN });
  } catch (error) {
    console.error('Failed to delete blob:', error);
    throw error;
  }
}
