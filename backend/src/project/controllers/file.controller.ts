import { Response } from 'express'
import { getConnectionManager } from '@/core/connectionManager'
import { getModelFactory } from '@/project/models/modelFactory'
import Project, { IProject } from '@/platform/models/project'
import { AuthRequest } from '@/core/authMiddleware'
import { uploadFile, deleteFile, getDownloadUrl } from '@/utils/storageService'
import { logProjectAction } from '@/utils/auditService'

/**
 * Handle file upload for a project.
 * POST /api/projects/:projectId/files/upload
 */
export const uploadProjectFile = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const { projectId } = req.params
        const file = req.file

        if (!file) {
            res.status(400).json({ error: 'No file uploaded' })
            return
        }

        const project = await Project.findById(projectId) as IProject | null
        if (!project) {
            res.status(404).json({ error: 'Project not found' })
            return
        }

        // Connect to project DB
        const connectionManager = getConnectionManager()
        const connection = await connectionManager.getConnection(projectId as string, project)
        const modelFactory = getModelFactory()
        const FileModel = modelFactory.getFileModel(connection)
        const AuditLogModel = modelFactory.getAuditLogModel(connection)

        // Generate unique key for storage
        const timestamp = Date.now()
        const safeName = file.originalname.replace(/[^a-zA-Z0-9.]/g, '_')
        const key = `${projectId}/${timestamp}-${safeName}`

        // Upload to S3
        const url = await uploadFile(file, key)

        // Store metadata in project DB
        const newFile = await FileModel.create({
            name: file.originalname,
            size: file.size,
            mime_type: file.mimetype,
            url: url, // Or store the key if we want to use presigned URLs exclusively
            uploaded_by: req.user?.userId || null,
            upload_date: new Date()
        })

        // Log to project audit
        await logProjectAction(AuditLogModel, {
            actor: req.user?.userId || 'anonymous',
            action: 'upload_file',
            resource: 'File',
            resourceId: newFile._id,
            details: { name: file.originalname, size: file.size, key },
            ip: req.ip
        })

        res.status(201).json({
            message: 'File uploaded successfully',
            file: newFile
        })
    } catch (error) {
        console.error('File upload error:', error)
        res.status(500).json({ error: 'Failed to upload file' })
    }
}

/**
 * List files for a project.
 * GET /api/projects/:projectId/files
 */
export const listProjectFiles = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const { projectId } = req.params
        const project = await Project.findById(projectId) as IProject | null
        if (!project) {
            res.status(404).json({ error: 'Project not found' })
            return
        }

        const connectionManager = getConnectionManager()
        const connection = await connectionManager.getConnection(projectId as string, project)
        const modelFactory = getModelFactory()
        const FileModel = modelFactory.getFileModel(connection)

        const files = await FileModel.find().sort({ createdAt: -1 })
        res.json(files)
    } catch (error) {
        console.error('List files error:', error)
        res.status(500).json({ error: 'Failed to list files' })
    }
}

/**
 * Delete a file.
 * DELETE /api/projects/:projectId/files/:fileId
 */
export const deleteProjectFile = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const { projectId, fileId } = req.params
        const project = await Project.findById(projectId) as IProject | null
        if (!project) {
            res.status(404).json({ error: 'Project not found' })
            return
        }

        const connectionManager = getConnectionManager()
        const connection = await connectionManager.getConnection(projectId as string, project)
        const modelFactory = getModelFactory()
        const FileModel = modelFactory.getFileModel(connection)
        const AuditLogModel = modelFactory.getAuditLogModel(connection)

        const fileRecord = await FileModel.findById(fileId)
        if (!fileRecord) {
            res.status(404).json({ error: 'File not found' })
            return
        }

        // Extract key from URL (this is a bit brittle, ideally store key in DB)
        // For now, assume key is at the end of the URL
        const urlParts = fileRecord.url.split('/')
        const key = `${projectId}/${urlParts[urlParts.length - 1]}`

        // Delete from S3
        try {
            await deleteFile(key)
        } catch (s3Error) {
            console.warn('Failed to delete from S3, but proceeding with DB record deletion:', s3Error)
        }

        // Delete from DB
        await FileModel.findByIdAndDelete(fileId)

        // Log to project audit
        await logProjectAction(AuditLogModel, {
            actor: req.user?.userId || 'anonymous',
            action: 'delete_file',
            resource: 'File',
            resourceId: fileId as string,
            details: { name: fileRecord.name, key },
            ip: req.ip
        })

        res.json({ message: 'File deleted successfully' })
    } catch (error) {
        console.error('Delete file error:', error)
        res.status(500).json({ error: 'Failed to delete file' })
    }
}
