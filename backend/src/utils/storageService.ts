import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3'
import { Upload } from '@aws-sdk/lib-storage'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

/**
 * S3-compatible storage service for handling file uploads/downloads/deletions.
 */

const s3Client = new S3Client({
    region: process.env.S3_REGION || 'us-east-1',
    endpoint: process.env.S3_ENDPOINT, // Optional for MinIO/R2
    credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY_ID || 'dummy',
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || 'dummy'
    },
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true'
})

const bucketName = process.env.S3_BUCKET_NAME || 'cloudspak-uploads'

export const uploadFile = async (
    file: Express.Multer.File,
    key: string
): Promise<string> => {
    try {
        const upload = new Upload({
            client: s3Client,
            params: {
                Bucket: bucketName,
                Key: key,
                Body: file.buffer,
                ContentType: file.mimetype
            }
        })

        await upload.done()

        // Return the URL (assuming public or pre-signed)
        // For now, return a standard S3 URL format
        return process.env.S3_PUBLIC_URL
            ? `${process.env.S3_PUBLIC_URL}/${key}`
            : `https://${bucketName}.s3.${process.env.S3_REGION || 'us-east-1'}.amazonaws.com/${key}`
    } catch (error) {
        console.error('S3 upload error:', error)
        throw new Error('Failed to upload file to storage')
    }
}

export const deleteFile = async (key: string): Promise<void> => {
    try {
        await s3Client.send(
            new DeleteObjectCommand({
                Bucket: bucketName,
                Key: key
            })
        )
    } catch (error) {
        console.error('S3 delete error:', error)
        throw new Error('Failed to delete file from storage')
    }
}

export const getDownloadUrl = async (key: string, expiresIn = 3600): Promise<string> => {
    try {
        const command = new GetObjectCommand({
            Bucket: bucketName,
            Key: key
        })
        return await getSignedUrl(s3Client, command, { expiresIn })
    } catch (error) {
        console.error('S3 presign error:', error)
        throw new Error('Failed to generate download URL')
    }
}
